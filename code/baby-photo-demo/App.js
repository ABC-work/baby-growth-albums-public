import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const STORAGE_KEYS = {
  session: 'babymoment:session',
  babies: 'babymoment:babies',
  activeBabyId: 'babymoment:activeBabyId',
  moments: 'babymoment:moments',
  family: 'babymoment:family',
  records: 'babymoment:records',
};

const APP_VERSION = '1.0.0';
const APP_NAME = '稚光';
const GENDERS = ['女宝', '男宝', '暂不选择'];
const TABS = [
  { key: 'home', label: '首页' },
  { key: 'album', label: '相册' },
  { key: 'record', label: '记录' },
  { key: 'family', label: '家庭' },
  { key: 'mine', label: '我的' },
];
const SCENES = ['日常', '辅食', '疫苗', '出游', '睡觉', '亲子', '里程碑'];

function makeId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function parseDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const date = new Date(String(value).replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3'));
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
  const date = parseDate(value);
  if (!date) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatDisplayDate(value) {
  const date = parseDate(value);
  if (!date) return '日期待确认';
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

function dayLabel(value) {
  const date = parseDate(value);
  if (!date) return '日期待确认';
  const today = formatDate(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (formatDate(date) === today) return '今天';
  if (formatDate(date) === formatDate(yesterday)) return '昨天';
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

function calculateAge(birthDateValue, targetDateValue = new Date()) {
  const birthDate = parseDate(birthDateValue);
  const targetDate = parseDate(targetDateValue) || new Date();
  if (!birthDate) return { years: 0, months: 0, days: 0, totalMonths: 0, label: '生日待填写' };
  if (targetDate < birthDate) return { years: 0, months: 0, days: 0, totalMonths: 0, label: '未出生' };
  let years = targetDate.getFullYear() - birthDate.getFullYear();
  let months = targetDate.getMonth() - birthDate.getMonth();
  let days = targetDate.getDate() - birthDate.getDate();
  if (days < 0) {
    months -= 1;
    days += new Date(targetDate.getFullYear(), targetDate.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  const totalMonths = Math.max(0, years * 12 + months);
  const label = years ? `${years}岁${months}个月` : totalMonths ? `${totalMonths}个月${days}天` : `第${Math.max(days + 1, 1)}天`;
  return { years, months, days, totalMonths, label };
}

function readExifDate(asset) {
  const exif = asset?.exif || {};
  const key = ['DateTimeOriginal', 'DateTimeDigitized', 'DateTime', 'CreationDate', 'CreateDate'].find((item) => exif[item]);
  return key ? parseDate(exif[key])?.toISOString() : null;
}

function guessScene(asset) {
  const source = `${asset.fileName || ''} ${asset.uri || ''}`.toLowerCase();
  if (source.includes('food') || source.includes('meal') || source.includes('eat')) return '辅食';
  if (source.includes('sleep') || source.includes('nap')) return '睡觉';
  if (source.includes('trip') || source.includes('park') || source.includes('outdoor')) return '出游';
  if (source.includes('vaccine')) return '疫苗';
  if (source.includes('walk') || source.includes('first')) return '里程碑';
  return '日常';
}

function sortByTime(items) {
  return [...items].sort((a, b) => {
    const left = parseDate(b.recordedAt || b.createdAt)?.getTime() || 0;
    const right = parseDate(a.recordedAt || a.createdAt)?.getTime() || 0;
    return left - right;
  });
}

function groupBy(items, getter) {
  return items.reduce((groups, item) => {
    const key = getter(item);
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
    return groups;
  }, {});
}

function createDefaultFamily() {
  return {
    id: makeId('family'),
    name: '小柚子的家庭',
    inviteCode: 'BM-5208',
    members: [
      { id: 'member-admin', name: '妈妈', role: '管理员', note: '全部权限', currentUser: true },
      { id: 'member-dad', name: '爸爸', role: '普通成员', note: '可查看、整理、互动' },
      { id: 'member-grandma', name: '外婆', role: '只读长辈', note: '可查看、点赞、评论' },
    ],
  };
}

export default function App() {
  const defaultBirthDate = formatDate(new Date(new Date().setFullYear(new Date().getFullYear() - 1)));
  const defaultLocalSession = { id: 'user-local', name: '妈妈', role: '管理员', authProvider: 'local' };
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState(defaultLocalSession);
  const [authStep, setAuthStep] = useState('guide');
  const [agree, setAgree] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [babies, setBabies] = useState([]);
  const [activeBabyId, setActiveBabyId] = useState('');
  const [babyDraft, setBabyDraft] = useState({ name: '小柚子', gender: '女宝', birthType: '已出生', birthDate: defaultBirthDate, avatarUri: '' });
  const [moments, setMoments] = useState([]);
  const [records, setRecords] = useState([]);
  const [family, setFamily] = useState(createDefaultFamily);
  const [activeTab, setActiveTab] = useState('home');
  const [message, setMessage] = useState('');
  const [showPublishSheet, setShowPublishSheet] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(null);
  const [showBabyEditor, setShowBabyEditor] = useState(false);
  const [editingBaby, setEditingBaby] = useState(null);
  const [settingsPanel, setSettingsPanel] = useState(null);
  const [notificationSettings, setNotificationSettings] = useState({
    moments: true,
    comments: true,
    vaccine: true,
    feeding: false,
  });
  const [privacySettings, setPrivacySettings] = useState({
    familyOnly: true,
    photoPermission: true,
    blockScreenshots: false,
    hideLocation: true,
  });
  const [cleanupOptions, setCleanupOptions] = useState({
    cache: true,
    failedUploads: true,
    oldMoments: false,
  });
  const [selectedMoment, setSelectedMoment] = useState(null);
  const [uploadState, setUploadState] = useState(null);
  const [albumFilter, setAlbumFilter] = useState('全部');
  const [recordEditor, setRecordEditor] = useState(null);
  const [diaryText, setDiaryText] = useState('');

  const activeBaby = babies.find((baby) => baby.id === activeBabyId) || babies[0] || null;
  const babyMoments = useMemo(() => sortByTime(moments.filter((moment) => moment.babyId === activeBaby?.id)), [moments, activeBaby?.id]);
  const timelineGroups = useMemo(() => groupBy(babyMoments, (moment) => dayLabel(moment.recordedAt || moment.createdAt)), [babyMoments]);
  const mediaMoments = useMemo(() => babyMoments.filter((moment) => moment.mediaUri), [babyMoments]);
  const filteredMedia = useMemo(
    () => mediaMoments.filter((moment) => albumFilter === '全部' || moment.scene === albumFilter || moment.ageLabel === albumFilter),
    [albumFilter, mediaMoments]
  );
  const pendingCount = babyMoments.filter((moment) => !moment.recordedAt).length;
  const babyRecords = useMemo(() => sortByTime(records.filter((record) => record.babyId === activeBaby?.id)), [records, activeBaby?.id]);
  const currentAge = activeBaby ? calculateAge(activeBaby.birthDate).label : '';

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const values = await AsyncStorage.multiGet(Object.values(STORAGE_KEYS));
        const saved = Object.fromEntries(Object.keys(STORAGE_KEYS).map((key, index) => [key, values[index]?.[1]]));
        if (!mounted) return;
        const savedBabies = saved.babies ? JSON.parse(saved.babies) : [];
        const savedSession = saved.session ? JSON.parse(saved.session) : null;
        setSession(savedSession && typeof savedSession === 'object' ? savedSession : defaultLocalSession);
        setBabies(Array.isArray(savedBabies) ? savedBabies : []);
        setActiveBabyId(saved.activeBabyId || savedBabies?.[0]?.id || '');
        setMoments(saved.moments ? JSON.parse(saved.moments) : []);
        setRecords(saved.records ? JSON.parse(saved.records) : []);
        setFamily(saved.family ? JSON.parse(saved.family) : createDefaultFamily());
      } catch (error) {
        setMessage('本地数据读取失败，可以继续使用并重新保存。');
      } finally {
        if (mounted) setReady(true);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.multiSet([
      [STORAGE_KEYS.session, JSON.stringify(session)],
      [STORAGE_KEYS.babies, JSON.stringify(babies)],
      [STORAGE_KEYS.activeBabyId, activeBabyId],
      [STORAGE_KEYS.moments, JSON.stringify(moments)],
      [STORAGE_KEYS.family, JSON.stringify(family)],
      [STORAGE_KEYS.records, JSON.stringify(records)],
    ]).catch(() => setMessage('本次修改还没有保存成功，请稍后再试。'));
  }, [activeBabyId, babies, family, moments, ready, records, session]);

  useEffect(() => {
    if (!uploadState || uploadState.done >= uploadState.total) return undefined;
    const timer = setTimeout(() => {
      setUploadState((current) => {
        if (!current) return null;
        const done = Math.min(current.total, current.done + 1);
        return { ...current, done, status: done >= current.total ? 'done' : 'uploading' };
      });
    }, 420);
    return () => clearTimeout(timer);
  }, [uploadState]);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(''), 2600);
    return () => clearTimeout(timer);
  }, [message]);

  if (!ready) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <View style={styles.centerState}>
          <ActivityIndicator color="#ff8a9a" />
          <Text style={styles.mutedText}>正在打开{APP_NAME}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!session) return renderAuth();
  if (!activeBaby) return renderBabySetup();

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.appShell}>
        <ScrollView contentContainerStyle={styles.page}>
          {message ? <Text style={styles.toast}>{message}</Text> : null}
          {activeTab === 'home' && renderHome()}
          {activeTab === 'album' && renderAlbum()}
          {activeTab === 'record' && renderRecord()}
          {activeTab === 'family' && renderFamily()}
          {activeTab === 'mine' && renderMine()}
        </ScrollView>
        {renderTabBar()}
        <Pressable style={styles.fab} onPress={() => setShowPublishSheet(true)}>
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      </View>
      {renderPublishSheet()}
      {renderDatePicker()}
      {renderMomentModal()}
      {renderRecordEditor()}
      {renderSettingsModal()}
      {renderBabyEditorModal()}
    </SafeAreaView>
  );

  function renderAuth() {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <ScrollView contentContainerStyle={styles.authPage}>
          {authStep === 'guide' ? (
            <>
              <View style={styles.heroMedia}>
                <Text style={styles.heroMark}>BabyMoment</Text>
              </View>
              <Text style={styles.kicker}>宝宝成长相册</Text>
              <Text style={styles.heroTitle}>把宝宝的每一天，整理成成长节点</Text>
              <Text style={styles.heroSubtitle}>选择照片、补充拍摄日期，系统会在本机生成时光轴、成长相册和育儿记录。</Text>
              <View style={styles.dots}><Text style={styles.dotActive}>●</Text><Text style={styles.dot}>●</Text><Text style={styles.dot}>●</Text></View>
              <Pressable style={styles.primaryButton} onPress={() => setAuthStep('login')}>
                <Text style={styles.primaryButtonText}>立即开启</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.brand}>{APP_NAME} BabyMoment</Text>
              <Text style={styles.heroTitle}>本机记录宝宝成长</Text>
              <Pressable style={styles.agreeRow} onPress={() => setAgree((value) => !value)}>
                <Text style={[styles.checkDot, agree && styles.checkDotActive]}>{agree ? '✓' : ''}</Text>
                <Text style={styles.mutedText}>我已阅读并同意《用户协议》和《隐私政策》</Text>
              </Pressable>
              <Pressable style={[styles.primaryButton, loginLoading && styles.disabled]} onPress={startLocalSession} disabled={loginLoading}>
                {loginLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>开始使用</Text>}
              </Pressable>
              <Text style={styles.helperText}>首版不需要账号。宝宝档案、导入记录和相册整理结果仅保存在本机。</Text>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  async function startLocalSession() {
    if (!agree) {
      Alert.alert('请先同意协议', '请先阅读并同意用户协议和隐私政策。');
      return;
    }
    setLoginLoading(true);
    setTimeout(() => {
      setSession({ id: 'user-local', name: '妈妈', role: '管理员' });
      setLoginLoading(false);
    }, 420);
  }

  function renderBabySetup() {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <ScrollView contentContainerStyle={styles.page}>
          <Text style={styles.pageTitle}>创建宝宝档案</Text>
          <Text style={styles.pageSubtitle}>创建后自动计算月龄，并生成家庭空间。</Text>
          {renderBabyForm(babyDraft, setBabyDraft)}
          <Pressable style={styles.primaryButton} onPress={() => saveBaby(babyDraft, true)}>
            <Text style={styles.primaryButtonText}>保存并邀请家人</Text>
          </Pressable>
        </ScrollView>
        {renderDatePicker()}
      </SafeAreaView>
    );
  }

  function renderBabyForm(value, setter) {
    return (
      <View style={styles.formCard}>
        <Pressable style={styles.avatarPicker} onPress={() => pickAvatar(setter)}>
          {value.avatarUri ? <Image source={{ uri: value.avatarUri }} style={styles.avatarLarge} /> : <Text style={styles.avatarText}>头像</Text>}
        </Pressable>
        <Text style={styles.inputLabel}>宝宝昵称</Text>
        <TextInput
          style={styles.textInput}
          value={value.name}
          onChangeText={(name) => setter((draft) => ({ ...draft, name }))}
          placeholder="1-12字"
          placeholderTextColor="#a0a3aa"
        />
        <Text style={styles.inputLabel}>出生状态</Text>
        <View style={styles.segmentRow}>
          {['已出生', '预产期'].map((item) => (
            <Pressable key={item} style={[styles.segment, value.birthType === item && styles.segmentActive]} onPress={() => setter((draft) => ({ ...draft, birthType: item }))}>
              <Text style={[styles.segmentText, value.birthType === item && styles.segmentTextActive]}>{item}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.inputLabel}>生日 / 预产期</Text>
        <Pressable style={styles.dateInput} onPress={() => setShowDatePicker({ value: value.birthDate, onConfirm: (birthDate) => setter((draft) => ({ ...draft, birthDate })) })}>
          <Text style={styles.dateInputText}>{formatDisplayDate(value.birthDate)}</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
        <Text style={styles.helperText}>当前：{calculateAge(value.birthDate).label}</Text>
        <Text style={styles.inputLabel}>性别</Text>
        <View style={styles.segmentRow}>
          {GENDERS.map((gender) => (
            <Pressable key={gender} style={[styles.segment, value.gender === gender && styles.segmentActive]} onPress={() => setter((draft) => ({ ...draft, gender }))}>
              <Text style={[styles.segmentText, value.gender === gender && styles.segmentTextActive]}>{gender}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    );
  }

  async function pickAvatar(setter) {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setMessage('允许访问照片后，才能设置宝宝头像。');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.85 });
    if (!result.canceled && result.assets?.[0]?.uri) setter((draft) => ({ ...draft, avatarUri: result.assets[0].uri }));
  }

  function saveBaby(value, firstBaby = false) {
    if (!value.name?.trim()) {
      Alert.alert('宝宝昵称不能为空', '请填写 1-12 字宝宝昵称。');
      return;
    }
    if (value.name.trim().length > 12) {
      Alert.alert('宝宝昵称太长', '宝宝昵称最多 12 个字。');
      return;
    }
    if (!formatDate(value.birthDate)) {
      Alert.alert('请选择日期', '生日或预产期必须通过日期选择器选择。');
      return;
    }
    if (value.birthType === '已出生' && parseDate(value.birthDate) > new Date()) {
      Alert.alert('生日不能晚于今天', '如果宝宝还未出生，请选择“预产期”。');
      return;
    }
    const nextBaby = { ...value, id: value.id || makeId('baby'), name: value.name.trim(), birthDate: formatDate(value.birthDate) };
    setBabies((current) => {
      const exists = current.some((baby) => baby.id === nextBaby.id);
      return exists ? current.map((baby) => (baby.id === nextBaby.id ? nextBaby : baby)) : [...current, nextBaby];
    });
    setFamily((current) => ({ ...current, name: `${nextBaby.name}的家庭` }));
    setActiveBabyId(nextBaby.id);
    setShowBabyEditor(false);
    setEditingBaby(null);
    setMessage(firstBaby ? '宝宝档案已创建，可以先导入照片。' : '宝宝档案已保存。');
  }

  function renderHome() {
    return (
      <>
        {renderBabyHeader()}
        {uploadState ? renderUploadState() : null}
        {pendingCount ? (
          <Pressable style={styles.noticeCard} onPress={() => setActiveTab('record')}>
            <Text style={styles.noticeTitle}>有 {pendingCount} 个瞬间需要补充拍摄日期</Text>
            <Text style={styles.noticeText}>去处理 ›</Text>
          </Pressable>
        ) : null}
        {babyMoments.length ? (
          Object.entries(timelineGroups).map(([date, items]) => (
            <View key={date} style={styles.section}>
              <Text style={styles.sectionTitle}>{date} · 动态</Text>
              {items.map((moment) => renderMomentCard(moment))}
            </View>
          ))
        ) : (
          renderEmpty('还没有宝宝动态', '导入第一张照片，或写一篇宝宝日记。', '导入照片', () => pickMedia())
        )}
      </>
    );
  }

  function renderBabyHeader() {
    return (
      <Pressable style={styles.babyHeader} onPress={() => {
        setEditingBaby(activeBaby);
        setShowBabyEditor(true);
        setActiveTab('mine');
      }}>
        {activeBaby.avatarUri ? <Image source={{ uri: activeBaby.avatarUri }} style={styles.avatar} /> : <View style={[styles.avatar, styles.avatarFallback]}><Text style={styles.avatarInitial}>{activeBaby.name.slice(0, 1)}</Text></View>}
        <View style={styles.flex}>
          <Text style={styles.pageTitle}>{activeBaby.name}</Text>
          <Text style={styles.pageSubtitle}>{currentAge} · {family.name}</Text>
        </View>
      </Pressable>
    );
  }

  function renderUploadState() {
    const progress = uploadState.total ? `${Math.round((uploadState.done / uploadState.total) * 100)}%` : '0%';
    return (
      <View style={styles.uploadState}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>{uploadState.status === 'done' ? '整理完成' : `本机整理 ${uploadState.done}/${uploadState.total}`}</Text>
          <Text style={styles.mutedText}>{progress}</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: progress }]} />
        </View>
      </View>
    );
  }

  function renderMomentCard(moment) {
    return (
      <Pressable key={moment.id} style={styles.timelineCard} onPress={() => setSelectedMoment(moment)} onLongPress={() => openMomentActions(moment)}>
        <View style={styles.rowBetween}>
          <Text style={styles.mutedText}>{moment.authorName || '妈妈'} · {formatDisplayDate(moment.recordedAt || moment.createdAt)}</Text>
          <Pressable hitSlop={12} onPress={() => openMomentActions(moment)}>
            <Text style={styles.moreText}>•••</Text>
          </Pressable>
        </View>
        {moment.mediaUri ? renderMedia(moment, styles.timelineImage) : null}
        <Text style={styles.cardTitle}>{moment.title}</Text>
        {moment.text ? <Text style={styles.bodyText}>{moment.text}</Text> : null}
        <View style={styles.tagRow}>
          {[moment.scene, moment.ageLabel, moment.type === 'video' ? '视频' : null].filter(Boolean).map((tag) => (
            <Text key={tag} style={styles.tag}>{tag}</Text>
          ))}
        </View>
        <View style={styles.actionRow}>
          <Pressable onPress={() => toggleLike(moment.id)}><Text style={styles.actionText}>点赞 {moment.liked ? '已赞' : moment.likes || 0}</Text></Pressable>
          <Text style={styles.actionText}>评论 {moment.comments?.length || 0}</Text>
          <Text style={styles.actionText}>收藏</Text>
        </View>
      </Pressable>
    );
  }

  function renderMedia(moment, style) {
    if (moment.mediaType === 'video') {
      return (
        <View style={[style, styles.videoThumb]}>
          <Text style={styles.videoText}>视频</Text>
        </View>
      );
    }
    return <Image source={{ uri: moment.mediaUri }} style={style} />;
  }

  function openMomentActions(moment) {
    Alert.alert(moment.title || '动态操作', '选择要执行的操作', [
      { text: '取消', style: 'cancel' },
      { text: '设为首页封面', onPress: () => setMessage('已设为首页封面。') },
      { text: '编辑日期/场景', onPress: () => setRecordEditor({ mode: 'moment', value: moment }) },
      { text: '删除', style: 'destructive', onPress: () => confirmDeleteMoment(moment.id) },
    ]);
  }

  function toggleLike(momentId) {
    setMoments((current) => current.map((moment) => (
      moment.id === momentId
        ? { ...moment, liked: !moment.liked, likes: Math.max(0, (moment.likes || 0) + (moment.liked ? -1 : 1)) }
        : moment
    )));
  }

  function renderAlbum() {
    const filters = ['全部', ...Array.from(new Set(mediaMoments.map((moment) => moment.scene))), ...Array.from(new Set(mediaMoments.map((moment) => moment.ageLabel))).slice(0, 4)];
    return (
      <>
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>相册</Text>
          <Pressable style={styles.smallPrimary} onPress={pickMedia}><Text style={styles.smallPrimaryText}>导入</Text></Pressable>
        </View>
        <TextInput style={styles.searchInput} value="搜索照片、人物、场景" editable={false} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {filters.map((filter) => (
            <Pressable key={filter} style={[styles.chip, albumFilter === filter && styles.chipActive]} onPress={() => setAlbumFilter(filter)}>
              <Text style={[styles.chipText, albumFilter === filter && styles.chipTextActive]}>{filter}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {filteredMedia.length ? (
          <View style={styles.mediaGrid}>
            {filteredMedia.map((moment) => (
              <Pressable key={moment.id} style={styles.mediaTile} onPress={() => setSelectedMoment(moment)}>
                {renderMedia(moment, styles.mediaImage)}
                <Text style={styles.mediaCaption} numberOfLines={1}>{moment.scene} · {moment.ageLabel}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          renderEmpty('还没有相册素材', '导入照片或视频后，会自动进入本机时光轴和相册。', '导入照片', pickMedia)
        )}
        <View style={styles.infoCard}>
          <Text style={styles.cardTitle}>本机私密相册</Text>
          <Text style={styles.mutedText}>照片、宝宝档案和整理结果保存在本机。删除 App 或清除本地数据后，这些整理记录会被移除。</Text>
        </View>
      </>
    );
  }

  function renderRecord() {
    const feedingRecords = babyRecords.filter((record) => record.type === 'feeding');
    const growthRecords = babyRecords.filter((record) => record.type === 'growth');
    return (
      <>
        <View style={styles.pageHeader}>
          <View>
            <Text style={styles.pageTitle}>成长记录</Text>
            <Text style={styles.pageSubtitle}>今天吃了多少、睡得怎样，随手记一下。</Text>
          </View>
          <Pressable style={styles.smallSecondary} onPress={() => setSettingsPanel('notifications')}><Text style={styles.secondaryButtonText}>提醒</Text></Pressable>
        </View>
        <View style={styles.recordGrid}>
          {renderRecordEntry('喂养', feedingRecords[0]?.amount || '今日 120ml', () => setRecordEditor({ mode: 'feeding' }))}
          {renderRecordEntry('睡眠', '12小时20分', () => setRecordEditor({ mode: 'sleep' }))}
          {renderRecordEntry('身高体重', growthRecords[0]?.amount || '新增测量', () => setRecordEditor({ mode: 'growth' }))}
          {renderRecordEntry('疫苗', '到点提醒', () => setMessage('疫苗表后续补全，提醒先保留。'))}
        </View>
        <View style={styles.chartCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>奶量趋势</Text>
            <Text style={styles.mutedText}>近 7 天</Text>
          </View>
          <View style={styles.chartBars}>
            {[42, 58, 46, 72, 64, 80, 76].map((height, index) => (
              <View key={index} style={[styles.chartBar, { height }]} />
            ))}
          </View>
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>最近记录</Text>
          {babyRecords.length ? babyRecords.map((record) => (
            <View key={record.id} style={styles.listRow}>
              <View style={styles.listIcon}><Text style={styles.listIconText}>{record.type === 'feeding' ? '奶' : '长'}</Text></View>
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>{record.title}</Text>
                <Text style={styles.mutedText}>{record.amount} · {formatDisplayDate(record.recordedAt)}</Text>
              </View>
              <Pressable onPress={() => confirmDeleteRecord(record.id)}><Text style={styles.deleteText}>删除</Text></Pressable>
            </View>
          )) : <Text style={styles.mutedText}>还没有成长记录。</Text>}
        </View>
      </>
    );
  }

  function renderRecordEntry(title, subtitle, onPress) {
    return (
      <Pressable style={styles.recordEntry} onPress={onPress}>
        <Text style={styles.recordEntryTitle}>{title}</Text>
        <Text style={styles.mutedText}>{subtitle}</Text>
      </Pressable>
    );
  }

  function renderFamily() {
    return (
      <>
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>家庭空间</Text>
          <Pressable style={styles.smallPrimary} onPress={inviteFamily}><Text style={styles.smallPrimaryText}>添加</Text></Pressable>
        </View>
        <View style={styles.inviteCard}>
          <View style={styles.qrBox}><Text style={styles.qrText}>QR</Text></View>
          <View style={styles.flex}>
            <Text style={styles.cardTitle}>本机家庭成员</Text>
            <Text style={styles.mutedText}>家庭成员用于标记查看和整理角色。首版不创建线上邀请链接，也不会上传宝宝照片。</Text>
          </View>
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>成员与权限</Text>
          {family.members.map((member) => (
            <View key={member.id} style={styles.listRow}>
              <View style={styles.memberAvatar}><Text style={styles.avatarInitial}>{member.name.slice(0, 1)}</Text></View>
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>{member.name}</Text>
                <Text style={styles.mutedText}>{member.role} · {member.note}</Text>
              </View>
              <Pressable onPress={() => editMember(member)}><Text style={styles.linkText}>权限</Text></Pressable>
            </View>
          ))}
        </View>
        <View style={styles.noticeCard}>
          <Text style={styles.noticeTitle}>权限规则</Text>
          <Text style={styles.noticeText}>管理员可整理照片、删除记录和维护成员；只读长辈用于标记查看角色。所有设置只保存在本机。</Text>
        </View>
      </>
    );
  }

  function inviteFamily() {
    Alert.alert('添加家庭成员', '添加后仅在本机用于角色标记，不会发送邀请或同步到云端。', [
      { text: '取消', style: 'cancel' },
      { text: '添加成员', onPress: addLocalMember },
    ]);
  }

  function addLocalMember() {
    setFamily((current) => ({
      ...current,
      members: [...current.members, { id: makeId('member'), name: `家人${current.members.length}`, role: '只读长辈', note: '可查看、点赞、评论' }],
    }));
    setMessage('家庭成员已添加到本机空间。');
  }

  function editMember(member) {
    if (member.currentUser) {
      Alert.alert('不能移除自己', '家庭空间至少保留 1 名管理员。');
      return;
    }
    Alert.alert(member.name, '调整成员权限', [
      { text: '取消', style: 'cancel' },
      { text: '设为普通成员', onPress: () => updateMember(member.id, '普通成员', '可查看、整理、互动') },
      { text: '设为只读长辈', onPress: () => updateMember(member.id, '只读长辈', '可查看、点赞、评论') },
      { text: '移除成员', style: 'destructive', onPress: () => removeMember(member.id) },
    ]);
  }

  function updateMember(memberId, role, note) {
    setFamily((current) => ({ ...current, members: current.members.map((member) => (member.id === memberId ? { ...member, role, note } : member)) }));
    setMessage('成员权限已更新。');
  }

  function removeMember(memberId) {
    setFamily((current) => ({ ...current, members: current.members.filter((member) => member.id !== memberId) }));
    setMessage('成员已从本机家庭空间移除。');
  }

  function renderMine() {
    return (
      <>
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>我的</Text>
        </View>
        <View style={styles.profileCard}>
          {activeBaby.avatarUri ? <Image source={{ uri: activeBaby.avatarUri }} style={styles.avatar} /> : <View style={[styles.avatar, styles.avatarFallback]}><Text style={styles.avatarInitial}>{activeBaby.name.slice(0, 1)}</Text></View>}
          <View style={styles.flex}>
            <Text style={styles.cardTitle}>妈妈 · {family.name}</Text>
            <Text style={styles.mutedText}>已保存 {babyMoments.length} 个瞬间，{family.members.length} 位本机家庭成员</Text>
          </View>
        </View>
        <View style={styles.section}>
          {renderSetting('宝宝档案', `${activeBaby.name}，${currentAge}`, () => {
            setEditingBaby(activeBaby);
            setShowBabyEditor(true);
          })}
          {renderSetting('消息通知', '动态 / 评论 / 疫苗 / 喂养', () => setSettingsPanel('notifications'))}
          {renderSetting('隐私设置', '宝宝照片权限保护', () => setSettingsPanel('privacy'))}
          {renderSetting('存储管理', `${Math.max(0, babyMoments.length * 8)}MB 本地缓存`, () => setSettingsPanel('storage'))}
          {renderSetting('清除本地数据', '重置 App', confirmClearData, true)}
          <Text style={styles.infoLine}>关于：{APP_NAME} v{APP_VERSION}</Text>
        </View>
      </>
    );
  }

  function renderSetting(title, value, onPress, danger = false) {
    return (
      <Pressable style={styles.settingRow} onPress={onPress}>
        <Text style={[styles.infoLine, danger && styles.deleteText]}>{title}</Text>
        <Text style={styles.settingValue}>{value} ›</Text>
      </Pressable>
    );
  }

  function renderPanelHeader(title, onClose, action) {
    return (
      <View style={styles.modalHeader}>
        <Pressable style={styles.modalHeaderButton} onPress={onClose}>
          <Text style={styles.linkText}>返回</Text>
        </Pressable>
        <Text style={styles.modalTitle}>{title}</Text>
        {action ? (
          <Pressable style={styles.modalHeaderButton} onPress={action.onPress}>
            <Text style={styles.linkText}>{action.label}</Text>
          </Pressable>
        ) : (
          <View style={styles.modalHeaderButton} />
        )}
      </View>
    );
  }

  function renderSettingsModal() {
    if (!settingsPanel) return null;
    const titles = {
      settings: '设置',
      notifications: '消息通知',
      privacy: '隐私设置',
      storage: '存储管理',
    };
    return (
      <Modal visible animationType="slide" onRequestClose={() => setSettingsPanel(null)}>
        <SafeAreaView style={styles.safeArea}>
          <ScrollView contentContainerStyle={styles.page}>
            {renderPanelHeader(titles[settingsPanel], () => setSettingsPanel(null), settingsPanel === 'settings' ? null : {
              label: '保存',
              onPress: () => {
                setSettingsPanel(null);
                setMessage('已保存。');
              },
            })}
            {settingsPanel === 'settings' && renderSettingsIndex()}
            {settingsPanel === 'notifications' && renderNotificationSettings()}
            {settingsPanel === 'privacy' && renderPrivacySettings()}
            {settingsPanel === 'storage' && renderStorageSettings()}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    );
  }

  function renderSettingsIndex() {
    return (
      <View style={styles.section}>
        {renderSetting('消息通知', '分类提醒开关', () => setSettingsPanel('notifications'))}
        {renderSetting('隐私设置', '照片权限与家庭可见范围', () => setSettingsPanel('privacy'))}
        {renderSetting('存储管理', '缓存、未完成整理、旧数据', () => setSettingsPanel('storage'))}
        {renderSetting('宝宝档案', `${activeBaby.name}，${currentAge}`, () => {
          setEditingBaby(activeBaby);
          setShowBabyEditor(true);
          setSettingsPanel(null);
        })}
      </View>
    );
  }

  function renderNotificationSettings() {
    return (
      <View style={styles.section}>
        {renderToggleRow('宝宝新动态', '导入照片、视频或日记时提醒', notificationSettings.moments, () => toggleNotification('moments'))}
        {renderToggleRow('评论和点赞', '有人互动时提醒', notificationSettings.comments, () => toggleNotification('comments'))}
        {renderToggleRow('疫苗提醒', '接种日期临近时提醒', notificationSettings.vaccine, () => toggleNotification('vaccine'))}
        {renderToggleRow('喂养提醒', '到点喂奶或辅食时提醒', notificationSettings.feeding, () => toggleNotification('feeding'))}
      </View>
    );
  }

  function renderPrivacySettings() {
    return (
      <View style={styles.section}>
        {renderToggleRow('仅家庭成员可见', '宝宝内容默认不公开', privacySettings.familyOnly, () => togglePrivacy('familyOnly'))}
        {renderToggleRow('宝宝照片权限保护', '访问照片前先说明用途，拒绝后不强制继续', privacySettings.photoPermission, () => togglePrivacy('photoPermission'))}
        {renderToggleRow('隐藏拍摄位置', '详情中不展示位置字段', privacySettings.hideLocation, () => togglePrivacy('hideLocation'))}
        {renderToggleRow('截图保护提醒', '检测到敏感内容时提示谨慎截图', privacySettings.blockScreenshots, () => togglePrivacy('blockScreenshots'))}
        <View style={styles.infoCard}>
          <Text style={styles.cardTitle}>照片默认只用于本机整理</Text>
          <Text style={styles.mutedText}>首版不会自动扫描相册，也不会自动上传宝宝照片。导入的素材仅用于生成本机时光轴和成长节点。</Text>
        </View>
      </View>
    );
  }

  function renderStorageSettings() {
    const oldCount = moments.filter((moment) => {
      const time = parseDate(moment.recordedAt || moment.createdAt)?.getTime();
      return time && Date.now() - time > 1000 * 60 * 60 * 24 * 90;
    }).length;
    return (
      <View style={styles.section}>
        <Text style={styles.mutedText}>选择要清理的内容，系统相册里的原照片不会被删除。</Text>
        {renderCheckRow('图片缓存', `${Math.max(0, babyMoments.length * 8)}MB 可清理`, cleanupOptions.cache, () => toggleCleanup('cache'))}
        {renderCheckRow('未完成整理任务', uploadState && uploadState.status !== 'done' ? '1 个任务' : '暂无', cleanupOptions.failedUploads, () => toggleCleanup('failedUploads'))}
        {renderCheckRow('90 天前旧动态', `${oldCount} 条可选删除`, cleanupOptions.oldMoments, () => toggleCleanup('oldMoments'))}
        <Pressable style={styles.primaryButton} onPress={() => applyStorageCleanup(oldCount)}>
          <Text style={styles.primaryButtonText}>批量清理</Text>
        </Pressable>
        <Pressable style={styles.secondaryButton} onPress={() => setSettingsPanel(null)}>
          <Text style={styles.secondaryButtonText}>先不清理</Text>
        </Pressable>
      </View>
    );
  }

  function renderToggleRow(title, subtitle, value, onPress) {
    return (
      <Pressable style={styles.toggleRow} onPress={onPress}>
        <View style={styles.flex}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.mutedText}>{subtitle}</Text>
        </View>
        <View style={[styles.switchTrack, value && styles.switchTrackActive]}>
          <View style={[styles.switchThumb, value && styles.switchThumbActive]} />
        </View>
      </Pressable>
    );
  }

  function renderCheckRow(title, subtitle, value, onPress) {
    return (
      <Pressable style={styles.toggleRow} onPress={onPress}>
        <View style={[styles.checkBox, value && styles.checkBoxActive]}>
          <Text style={styles.checkBoxText}>{value ? '✓' : ''}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.mutedText}>{subtitle}</Text>
        </View>
      </Pressable>
    );
  }

  function toggleNotification(key) {
    setNotificationSettings((current) => ({ ...current, [key]: !current[key] }));
  }

  function togglePrivacy(key) {
    setPrivacySettings((current) => ({ ...current, [key]: !current[key] }));
  }

  function toggleCleanup(key) {
    setCleanupOptions((current) => ({ ...current, [key]: !current[key] }));
  }

  function applyStorageCleanup(oldCount) {
    if (!cleanupOptions.cache && !cleanupOptions.failedUploads && !cleanupOptions.oldMoments) {
      setMessage('先选一个要清理的内容。');
      return;
    }
    if (cleanupOptions.failedUploads && uploadState?.status !== 'done') {
      setUploadState(null);
    }
    if (cleanupOptions.oldMoments && oldCount) {
      const cutoff = Date.now() - 1000 * 60 * 60 * 24 * 90;
      setMoments((current) => current.filter((moment) => {
        const time = parseDate(moment.recordedAt || moment.createdAt)?.getTime();
        return !time || time >= cutoff;
      }));
    }
    setSettingsPanel(null);
    setMessage('清理完成。');
  }

  function renderBabyEditorModal() {
    if (!showBabyEditor || !editingBaby) return null;
    return (
      <Modal visible animationType="slide" onRequestClose={() => setShowBabyEditor(false)}>
        <SafeAreaView style={styles.safeArea}>
          <ScrollView contentContainerStyle={styles.page}>
            {renderPanelHeader('宝宝档案', () => setShowBabyEditor(false), {
              label: '保存',
              onPress: () => saveBaby(editingBaby),
            })}
            {renderBabyForm(editingBaby, setEditingBaby)}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    );
  }

  async function requestPhotoPermission() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('需要照片权限', '请选择要整理的宝宝照片。照片默认只保存在本机，不会自动上传。');
      return false;
    }
    return true;
  }

  async function readCapturedAt(asset) {
    const exifDate = readExifDate(asset);
    if (exifDate) return exifDate;
    if (!asset.assetId) return null;
    try {
      let permission = await MediaLibrary.getPermissionsAsync(false);
      if (!permission.granted) permission = await MediaLibrary.requestPermissionsAsync(false, ['photo']);
      if (!permission.granted) return null;
      const info = await MediaLibrary.getAssetInfoAsync(asset.assetId, { shouldDownloadFromNetwork: false });
      return info?.creationTime ? new Date(info.creationTime).toISOString() : null;
    } catch (error) {
      return null;
    }
  }

  async function pickMedia() {
    if (!activeBaby) return;
    setShowPublishSheet(false);
    const granted = await requestPhotoPermission();
    if (!granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      selectionLimit: 20,
      quality: 0.9,
      exif: true,
    });
    if (result.canceled || !result.assets?.length) {
      setMessage('这次没有选择照片。');
      return;
    }
    const existing = new Set(moments.map((moment) => moment.assetId || moment.mediaUri));
    const nextMoments = [];
    for (const asset of result.assets) {
      const key = asset.assetId || asset.uri;
      if (existing.has(key)) continue;
      const recordedAt = await readCapturedAt(asset);
      const scene = guessScene(asset);
      nextMoments.push({
        id: makeId('moment'),
        babyId: activeBaby.id,
        assetId: asset.assetId || '',
        type: asset.type === 'video' ? 'video' : 'photo',
        mediaType: asset.type === 'video' ? 'video' : 'image',
        mediaUri: asset.uri,
        title: asset.fileName ? asset.fileName.replace(/\.[^.]+$/, '') : `${scene}瞬间`,
        text: '',
        scene,
        ageLabel: calculateAge(activeBaby.birthDate, recordedAt || new Date()).label,
        recordedAt,
        createdAt: new Date().toISOString(),
        authorName: '妈妈',
        likes: 0,
        comments: [],
      });
    }
    setMoments((current) => sortByTime([...nextMoments, ...current]));
    setUploadState({ total: nextMoments.length || result.assets.length, done: 0, status: 'uploading' });
    setActiveTab('home');
    setMessage(nextMoments.length ? `已导入 ${nextMoments.length} 个瞬间，正在本机整理。` : '这些素材已经导入过了。');
  }

  function createDiary() {
    if (!diaryText.trim()) {
      Alert.alert('日记不能为空', '请先写下宝宝今天的成长瞬间。');
      return;
    }
    const now = new Date().toISOString();
    setMoments((current) => sortByTime([{
      id: makeId('moment'),
      babyId: activeBaby.id,
      type: 'diary',
      title: '宝宝日记',
      text: diaryText.trim(),
      scene: '日记',
      ageLabel: calculateAge(activeBaby.birthDate, now).label,
      recordedAt: now,
      createdAt: now,
      authorName: '妈妈',
      likes: 0,
      comments: [],
    }, ...current]));
    setDiaryText('');
    setShowPublishSheet(false);
    setActiveTab('home');
    setMessage('日记已发布到时光轴。');
  }

  function confirmDeleteMoment(momentId) {
    Alert.alert('删除这条动态？', `只会从${APP_NAME}移除，不会删除系统相册里的原照片。`, [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: () => {
        setMoments((current) => current.filter((moment) => moment.id !== momentId));
        setSelectedMoment(null);
        setMessage('动态已删除。');
      } },
    ]);
  }

  function confirmDeleteRecord(recordId) {
    Alert.alert('删除这条记录？', '删除后统计会立即刷新。', [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: () => setRecords((current) => current.filter((record) => record.id !== recordId)) },
    ]);
  }

  function confirmClearData() {
    Alert.alert('清除本地数据？', '将删除 App 内的宝宝档案、导入记录和整理结果，不会删除系统相册里的照片。', [
      { text: '取消', style: 'cancel' },
      { text: '确认清除', style: 'destructive', onPress: async () => {
        await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
        setSession(null);
        setBabies([]);
        setActiveBabyId('');
        setMoments([]);
        setRecords([]);
        setFamily(createDefaultFamily());
        setAuthStep('guide');
        setAgree(false);
      } },
    ]);
  }

  function renderPublishSheet() {
    return (
      <Modal visible={showPublishSheet} transparent animationType="slide" onRequestClose={() => setShowPublishSheet(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setShowPublishSheet(false)}>
          <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
            <View style={styles.grabber} />
            <Text style={styles.sectionTitle}>添加到时光轴</Text>
            <Pressable style={styles.sheetAction} onPress={pickMedia}><Text style={styles.sheetIcon}>册</Text><Text style={styles.cardTitle}>从相册选择</Text></Pressable>
            <Pressable style={styles.sheetAction} onPress={pickMedia}><Text style={styles.sheetIcon}>片</Text><Text style={styles.cardTitle}>导入照片或视频</Text></Pressable>
            <View style={styles.diaryBox}>
              <TextInput
                style={styles.diaryInput}
                value={diaryText}
                onChangeText={setDiaryText}
                multiline
                placeholder="写一段宝宝日记..."
                placeholderTextColor="#a0a3aa"
              />
              <Pressable style={styles.primaryButton} onPress={createDiary}><Text style={styles.primaryButtonText}>保存日记</Text></Pressable>
            </View>
            <Pressable style={styles.sheetAction} onPress={() => {
              setShowPublishSheet(false);
              setActiveTab('record');
            }}><Text style={styles.sheetIcon}>录</Text><Text style={styles.cardTitle}>快速成长记录</Text></Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    );
  }

  function renderDatePicker() {
    if (!showDatePicker) return null;
    const current = parseDate(showDatePicker.value) || new Date();
    const year = current.getFullYear();
    const month = current.getMonth() + 1;
    const day = current.getDate();
    const years = Array.from({ length: 12 }, (_, index) => new Date().getFullYear() - 10 + index);
    const months = Array.from({ length: 12 }, (_, index) => index + 1);
    const days = Array.from({ length: 31 }, (_, index) => index + 1);
    const selected = formatDate(new Date(year, month - 1, day));
    const updateDatePart = (nextYear, nextMonth, nextDay) => {
      setShowDatePicker((picker) => ({ ...picker, value: formatDate(new Date(nextYear, nextMonth - 1, nextDay)) }));
    };

    return (
      <Modal visible transparent animationType="fade" onRequestClose={() => setShowDatePicker(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.datePicker}>
            <Text style={styles.sectionTitle}>选择日期</Text>
            <View style={styles.pickerColumns}>
              {renderPickerColumn(years, year, (value) => updateDatePart(value, month, day), '年')}
              {renderPickerColumn(months, month, (value) => updateDatePart(year, value, day), '月')}
              {renderPickerColumn(days, day, (value) => updateDatePart(year, month, value), '日')}
            </View>
            <Text style={styles.helperText}>已选：{formatDisplayDate(selected)}</Text>
            <View style={styles.buttonRow}>
              <Pressable style={styles.secondaryButtonFlex} onPress={() => setShowDatePicker(null)}><Text style={styles.secondaryButtonText}>取消</Text></Pressable>
              <Pressable style={styles.primaryButtonFlex} onPress={() => {
                showDatePicker.onConfirm(selected);
                setShowDatePicker(null);
              }}><Text style={styles.primaryButtonText}>确认</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  function renderPickerColumn(values, current, setter, suffix) {
    const currentIndex = Math.max(0, values.indexOf(current));
    const visible = values.slice(Math.max(0, currentIndex - 2), Math.min(values.length, currentIndex + 3));
    return (
      <View style={styles.pickerColumn}>
        <Pressable style={styles.pickerControl} onPress={() => setter(values[Math.max(0, currentIndex - 1)])}><Text style={styles.pickerControlText}>⌃</Text></Pressable>
        {visible.map((value) => (
          <Pressable key={value} style={[styles.pickerItem, value === current && styles.pickerItemActive]} onPress={() => setter(value)}>
            <Text style={[styles.pickerItemText, value === current && styles.pickerItemTextActive]}>{value}{suffix}</Text>
          </Pressable>
        ))}
        <Pressable style={styles.pickerControl} onPress={() => setter(values[Math.min(values.length - 1, currentIndex + 1)])}><Text style={styles.pickerControlText}>⌄</Text></Pressable>
      </View>
    );
  }

  function renderMomentModal() {
    return (
      <Modal visible={!!selectedMoment} animationType="slide" onRequestClose={() => setSelectedMoment(null)}>
        <SafeAreaView style={styles.safeArea}>
          <ScrollView contentContainerStyle={styles.page}>
            <Pressable style={styles.backButton} onPress={() => setSelectedMoment(null)}><Text style={styles.linkText}>‹ 返回</Text></Pressable>
            {selectedMoment ? (
              <>
                {selectedMoment.mediaUri ? renderMedia(selectedMoment, styles.detailImage) : null}
                <View style={styles.section}>
                  <Text style={styles.pageTitle}>{selectedMoment.title}</Text>
                  {selectedMoment.text ? <Text style={styles.bodyText}>{selectedMoment.text}</Text> : null}
                  <Text style={styles.infoLine}>拍摄/记录时间：{formatDisplayDate(selectedMoment.recordedAt || selectedMoment.createdAt)}</Text>
                  <Text style={styles.infoLine}>宝宝年龄：{selectedMoment.ageLabel}</Text>
                  <Text style={styles.infoLine}>场景分类：{selectedMoment.scene}</Text>
                  <View style={styles.tagRow}>
                    {[selectedMoment.scene, selectedMoment.ageLabel, selectedMoment.type].filter(Boolean).map((tag) => <Text key={tag} style={styles.tag}>{tag}</Text>)}
                  </View>
                </View>
                <View style={styles.buttonRow}>
                  <Pressable style={styles.secondaryButtonFlex} onPress={() => setRecordEditor({ mode: 'moment', value: selectedMoment })}><Text style={styles.secondaryButtonText}>编辑</Text></Pressable>
                  <Pressable style={styles.deleteButtonFlex} onPress={() => confirmDeleteMoment(selectedMoment.id)}><Text style={styles.deleteButtonText}>删除</Text></Pressable>
                </View>
              </>
            ) : null}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    );
  }

  function renderRecordEditor() {
    if (!recordEditor) return null;
    if (recordEditor.mode === 'moment') return renderMomentEditor();
    const isGrowth = recordEditor.mode === 'growth';
    return (
      <Modal visible transparent animationType="slide" onRequestClose={() => setRecordEditor(null)}>
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheet}>
            <View style={styles.grabber} />
            <Text style={styles.sectionTitle}>{isGrowth ? '新增身高体重' : recordEditor.mode === 'sleep' ? '新增睡眠记录' : '新增喂养记录'}</Text>
            <Pressable style={styles.primaryButton} onPress={() => addRecord(recordEditor.mode)}>
              <Text style={styles.primaryButtonText}>保存记录</Text>
            </Pressable>
            <Pressable style={styles.secondaryButton} onPress={() => setRecordEditor(null)}><Text style={styles.secondaryButtonText}>取消</Text></Pressable>
          </View>
        </View>
      </Modal>
    );
  }

  function renderMomentEditor() {
    const moment = recordEditor.value;
    return (
      <Modal visible transparent animationType="slide" onRequestClose={() => setRecordEditor(null)}>
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheet}>
            <View style={styles.grabber} />
            <Text style={styles.sectionTitle}>编辑日期和场景</Text>
            <Pressable style={styles.dateInput} onPress={() => setShowDatePicker({
              value: moment.recordedAt || moment.createdAt,
              onConfirm: (date) => {
                const nextValue = { ...moment, recordedAt: date, ageLabel: calculateAge(activeBaby.birthDate, date).label };
                setMoments((current) => current.map((item) => item.id === moment.id ? nextValue : item));
                setRecordEditor((current) => ({ ...current, value: nextValue }));
                setSelectedMoment(nextValue);
              },
            })}>
              <Text style={styles.dateInputText}>{formatDisplayDate(moment.recordedAt || moment.createdAt)}</Text>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
            <View style={styles.chipRowWrap}>
              {SCENES.map((scene) => (
                <Pressable key={scene} style={[styles.chip, moment.scene === scene && styles.chipActive]} onPress={() => {
                  const nextValue = { ...moment, scene };
                  setMoments((current) => current.map((item) => item.id === moment.id ? nextValue : item));
                  setRecordEditor((current) => ({ ...current, value: nextValue }));
                  setSelectedMoment(nextValue);
                }}>
                  <Text style={[styles.chipText, moment.scene === scene && styles.chipTextActive]}>{scene}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable style={styles.primaryButton} onPress={() => {
              setRecordEditor(null);
              setMessage('照片信息已保存。');
            }}><Text style={styles.primaryButtonText}>完成</Text></Pressable>
          </View>
        </View>
      </Modal>
    );
  }

  function addRecord(type) {
    const now = new Date().toISOString();
    const record = {
      id: makeId(type),
      babyId: activeBaby.id,
      type: type === 'growth' ? 'growth' : 'feeding',
      title: type === 'growth' ? '身高体重' : type === 'sleep' ? '睡眠' : '配方奶',
      amount: type === 'growth' ? '72cm / 8.6kg' : type === 'sleep' ? '12小时20分' : '120ml',
      recordedAt: now,
    };
    setRecords((current) => sortByTime([record, ...current]));
    setMoments((current) => sortByTime([{
      id: makeId('moment'),
      babyId: activeBaby.id,
      type: 'record',
      title: record.title,
      text: record.amount,
      scene: '成长记录',
      ageLabel: calculateAge(activeBaby.birthDate, now).label,
      recordedAt: now,
      createdAt: now,
      authorName: '妈妈',
      likes: 0,
      comments: [],
    }, ...current]));
    setRecordEditor(null);
    setMessage('记录已保存，统计和时光轴已刷新。');
  }

  function renderEmpty(title, text, action, onPress) {
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyTitle}>{title}</Text>
        <Text style={styles.mutedText}>{text}</Text>
        <Pressable style={styles.primaryButton} onPress={onPress}><Text style={styles.primaryButtonText}>{action}</Text></Pressable>
      </View>
    );
  }

  function renderTabBar() {
    return (
      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <Pressable key={tab.key} style={styles.tabItem} onPress={() => setActiveTab(tab.key)}>
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>{tab.label}</Text>
          </Pressable>
        ))}
      </View>
    );
  }
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f9f9f9' },
  appShell: { flex: 1 },
  page: { padding: 18, paddingBottom: 112, gap: 16 },
  authPage: { flexGrow: 1, justifyContent: 'center', padding: 22, gap: 16 },
  centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  heroMedia: { height: 220, borderRadius: 24, backgroundColor: '#ffe1e7', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#ffd0da' },
  heroMark: { color: '#e85d72', fontSize: 22, fontWeight: '900' },
  kicker: { color: '#e85d72', fontSize: 14, fontWeight: '900' },
  brand: { color: '#e85d72', fontSize: 18, fontWeight: '900' },
  heroTitle: { color: '#202124', fontSize: 34, lineHeight: 40, fontWeight: '900' },
  heroSubtitle: { color: '#74777d', fontSize: 16, lineHeight: 24 },
  dots: { flexDirection: 'row', gap: 8 },
  dotActive: { color: '#ff8a9a' },
  dot: { color: '#ded7d7' },
  pageHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  modalHeader: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  modalHeaderButton: { width: 68, minHeight: 44, justifyContent: 'center' },
  modalTitle: { flex: 1, color: '#202124', fontSize: 18, fontWeight: '900', textAlign: 'center' },
  babyHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8' },
  pageTitle: { color: '#202124', fontSize: 28, lineHeight: 34, fontWeight: '900' },
  pageSubtitle: { color: '#74777d', fontSize: 15, lineHeight: 22 },
  section: { gap: 12, padding: 16, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8' },
  sectionTitle: { color: '#202124', fontSize: 19, fontWeight: '900' },
  cardTitle: { color: '#202124', fontSize: 16, fontWeight: '900', lineHeight: 22 },
  bodyText: { color: '#4b4f56', fontSize: 15, lineHeight: 22 },
  mutedText: { color: '#74777d', fontSize: 14, lineHeight: 20 },
  helperText: { color: '#8b8d93', fontSize: 12, lineHeight: 18 },
  infoLine: { color: '#34373d', fontSize: 15, lineHeight: 22 },
  toast: { color: '#2f7b60', backgroundColor: '#eaf8f1', borderRadius: 12, padding: 10, fontWeight: '800', overflow: 'hidden' },
  flex: { flex: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  formCard: { gap: 12, padding: 16, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8' },
  inputLabel: { color: '#4b4f56', fontSize: 14, fontWeight: '900' },
  textInput: { minHeight: 50, borderRadius: 14, borderWidth: 1, borderColor: '#ece8e8', backgroundColor: '#fff', color: '#202124', paddingHorizontal: 14, fontSize: 16 },
  dateInput: { minHeight: 50, borderRadius: 14, borderWidth: 1, borderColor: '#ece8e8', backgroundColor: '#fff', paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateInputText: { color: '#202124', fontSize: 16, fontWeight: '800' },
  chevron: { color: '#ff8a9a', fontSize: 24, fontWeight: '900' },
  avatarPicker: { alignSelf: 'center', width: 92, height: 92, borderRadius: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff0f3', borderWidth: 1, borderColor: '#ffd0da' },
  avatarLarge: { width: 92, height: 92, borderRadius: 46 },
  avatarText: { color: '#e85d72', fontWeight: '900' },
  avatar: { width: 58, height: 58, borderRadius: 29 },
  avatarFallback: { backgroundColor: '#ffe1e7', alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: '#e85d72', fontSize: 20, fontWeight: '900' },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segment: { flex: 1, minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: '#ece8e8', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  segmentActive: { borderColor: '#ff8a9a', backgroundColor: '#fff0f3' },
  segmentText: { color: '#74777d', fontWeight: '900' },
  segmentTextActive: { color: '#e85d72' },
  primaryButton: { minHeight: 52, borderRadius: 16, backgroundColor: '#ff8a9a', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  primaryButtonFlex: { flex: 1, minHeight: 50, borderRadius: 16, backgroundColor: '#ff8a9a', alignItems: 'center', justifyContent: 'center' },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '900' },
  secondaryButton: { minHeight: 52, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  secondaryButtonFlex: { flex: 1, minHeight: 50, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8', alignItems: 'center', justifyContent: 'center' },
  secondaryButtonText: { color: '#202124', fontSize: 15, fontWeight: '900' },
  smallPrimary: { minHeight: 44, borderRadius: 14, backgroundColor: '#ff8a9a', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  smallPrimaryText: { color: '#fff', fontWeight: '900' },
  smallSecondary: { minHeight: 44, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  disabled: { opacity: 0.7 },
  agreeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  checkDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: '#d5d1d1', color: '#fff', textAlign: 'center', lineHeight: 22, fontWeight: '900' },
  checkDotActive: { backgroundColor: '#ff8a9a', borderColor: '#ff8a9a' },
  uploadState: { gap: 10, padding: 14, borderRadius: 16, backgroundColor: '#fff4d8', borderWidth: 1, borderColor: '#ffe8a3' },
  progressTrack: { height: 8, borderRadius: 8, backgroundColor: '#fff' },
  progressFill: { height: 8, borderRadius: 8, backgroundColor: '#4a90e2' },
  noticeCard: { gap: 6, padding: 14, borderRadius: 16, backgroundColor: '#fff4d8', borderWidth: 1, borderColor: '#ffe8a3' },
  noticeTitle: { color: '#5e4411', fontSize: 15, fontWeight: '900' },
  noticeText: { color: '#7b5a14', fontSize: 14, lineHeight: 20 },
  timelineCard: { gap: 10, padding: 12, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8' },
  timelineImage: { width: '100%', height: 210, borderRadius: 14, backgroundColor: '#e8e8e8' },
  detailImage: { width: '100%', height: 380, borderRadius: 18, backgroundColor: '#e8e8e8' },
  videoThumb: { backgroundColor: '#dcecff', alignItems: 'center', justifyContent: 'center' },
  videoText: { color: '#1e5fa8', fontWeight: '900', fontSize: 18 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { color: '#e85d72', backgroundColor: '#fff0f3', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, fontSize: 12, fontWeight: '900', overflow: 'hidden' },
  actionRow: { flexDirection: 'row', gap: 18, paddingTop: 4 },
  actionText: { color: '#74777d', fontSize: 13, fontWeight: '800' },
  moreText: { color: '#74777d', fontSize: 18, fontWeight: '900' },
  searchInput: { minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: '#ece8e8', backgroundColor: '#fff', paddingHorizontal: 14, color: '#74777d' },
  chipRow: { gap: 8, paddingVertical: 2 },
  chipRowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 40, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  chipActive: { borderColor: '#ff8a9a', backgroundColor: '#fff0f3' },
  chipText: { color: '#74777d', fontWeight: '900' },
  chipTextActive: { color: '#e85d72' },
  mediaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  mediaTile: { width: '31.5%', gap: 6 },
  mediaImage: { width: '100%', aspectRatio: 1, borderRadius: 14, backgroundColor: '#e8e8e8' },
  mediaCaption: { color: '#4b4f56', fontSize: 12, fontWeight: '800' },
  infoCard: { gap: 8, padding: 14, borderRadius: 16, backgroundColor: '#eef6ff', borderWidth: 1, borderColor: '#d6e9ff' },
  recordGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  recordEntry: { width: '48.5%', minHeight: 96, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8', padding: 14, justifyContent: 'space-between' },
  recordEntryTitle: { color: '#202124', fontSize: 18, fontWeight: '900' },
  chartCard: { gap: 16, padding: 16, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8' },
  chartBars: { height: 100, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', borderBottomWidth: 1, borderBottomColor: '#ece8e8' },
  chartBar: { width: 20, borderTopLeftRadius: 8, borderTopRightRadius: 8, backgroundColor: '#4a90e2' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f3eeee' },
  listIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#fff0f3', alignItems: 'center', justifyContent: 'center' },
  listIconText: { color: '#e85d72', fontWeight: '900' },
  memberAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#dcecff', alignItems: 'center', justifyContent: 'center' },
  inviteCard: { flexDirection: 'row', gap: 14, padding: 16, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8' },
  qrBox: { width: 86, height: 86, borderRadius: 18, backgroundColor: '#202124', alignItems: 'center', justifyContent: 'center' },
  qrText: { color: '#fff', fontSize: 22, fontWeight: '900' },
  profileCard: { flexDirection: 'row', gap: 14, alignItems: 'center', padding: 16, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8' },
  settingRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottomWidth: 1, borderBottomColor: '#f3eeee' },
  settingValue: { color: '#74777d', fontSize: 14 },
  toggleRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f3eeee' },
  switchTrack: { width: 52, height: 32, borderRadius: 16, backgroundColor: '#ded7d7', padding: 3, justifyContent: 'center' },
  switchTrackActive: { backgroundColor: '#ff8a9a' },
  switchThumb: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff' },
  switchThumbActive: { alignSelf: 'flex-end' },
  checkBox: { width: 28, height: 28, borderRadius: 8, borderWidth: 1, borderColor: '#d5d1d1', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  checkBoxActive: { borderColor: '#ff8a9a', backgroundColor: '#ff8a9a' },
  checkBoxText: { color: '#fff', fontWeight: '900' },
  emptyState: { gap: 12, padding: 24, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8', alignItems: 'flex-start' },
  emptyTitle: { color: '#202124', fontSize: 22, fontWeight: '900' },
  sheetBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(32,33,36,0.32)' },
  sheet: { gap: 14, padding: 18, paddingBottom: 28, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: '#f9f9f9' },
  grabber: { alignSelf: 'center', width: 42, height: 5, borderRadius: 4, backgroundColor: '#d7d2d2' },
  sheetAction: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8' },
  sheetIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#fff0f3', color: '#e85d72', lineHeight: 34, textAlign: 'center', fontWeight: '900' },
  diaryBox: { gap: 10, padding: 12, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8' },
  diaryInput: { minHeight: 82, color: '#202124', fontSize: 16, textAlignVertical: 'top' },
  modalBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18, backgroundColor: 'rgba(32,33,36,0.32)' },
  datePicker: { width: '100%', gap: 14, padding: 18, borderRadius: 22, backgroundColor: '#fff' },
  pickerColumns: { flexDirection: 'row', gap: 8 },
  pickerColumn: { flex: 1, alignItems: 'center', gap: 6 },
  pickerControl: { minHeight: 34, alignItems: 'center', justifyContent: 'center' },
  pickerControlText: { color: '#ff8a9a', fontSize: 22, fontWeight: '900' },
  pickerItem: { minHeight: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, borderRadius: 10 },
  pickerItemActive: { backgroundColor: '#fff0f3' },
  pickerItemText: { color: '#74777d', fontWeight: '800' },
  pickerItemTextActive: { color: '#e85d72' },
  buttonRow: { flexDirection: 'row', gap: 10 },
  backButton: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  linkText: { color: '#e85d72', fontWeight: '900' },
  deleteText: { color: '#cf3d4d', fontWeight: '900' },
  deleteButtonFlex: { flex: 1, minHeight: 50, borderRadius: 16, backgroundColor: '#fff0f3', alignItems: 'center', justifyContent: 'center' },
  deleteButtonText: { color: '#cf3d4d', fontWeight: '900' },
  tabBar: { position: 'absolute', left: 12, right: 12, bottom: 10, height: 72, borderRadius: 22, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ece8e8', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 4, shadowColor: '#202124', shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  tabItem: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  tabText: { color: '#74777d', fontSize: 12, fontWeight: '900' },
  tabTextActive: { color: '#e85d72' },
  fab: { position: 'absolute', bottom: 58, left: '50%', marginLeft: -28, width: 56, height: 56, borderRadius: 28, backgroundColor: '#ff8a9a', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#f9f9f9' },
  fabText: { color: '#fff', fontSize: 34, lineHeight: 38, fontWeight: '700' },
});
