INSERT INTO creators (id, platform, username, display_name, bio, country, profile_url, avatar_url, followers, following, posts_count, engagement_rate, email, verified, avg_likes, avg_comments, recent_post_at, audience_country, audience_gender, audience_age_range, contact_email_source, engagement_quality_score, fake_follower_risk, score, last_synced_at) VALUES
('ig_001','instagram','piano.daily','Piano Daily','Pianist sharing daily classical piano practice, tutorials and performance clips.','US','https://www.instagram.com/piano.daily/','https://api.dicebear.com/8.x/initials/svg?seed=Piano%20Daily',420000,900,300,0.046,'booking@pianodaily.example',1,17830,1546,'2026-06-06T00:00:00Z','US','mixed','18-34','bio',55,'low',91,'2026-06-06T12:00:00Z'),
('ig_002','instagram','violin.stage','Violin Stage','Violinist posting strings practice, concert excerpts and classical music education.','GB','https://www.instagram.com/violin.stage/','https://api.dicebear.com/8.x/initials/svg?seed=Violin%20Stage',138000,520,99,0.072,NULL,0,9140,795,'2026-06-06T00:00:00Z','GB','mixed','18-34',NULL,86,'low',83,'2026-06-06T12:00:00Z'),
('ig_003','instagram','keyswithlina','Lina Keys','Jazz pianist and keyboard creator making short lessons for intermediate players.','DE','https://www.instagram.com/keyswithlina/','https://api.dicebear.com/8.x/initials/svg?seed=Lina%20Keys',86000,430,61,0.058,'hello@linakeys.example',0,4598,399,'2026-06-06T00:00:00Z','DE','mixed','18-34','bio',70,'low',88,'2026-06-06T12:00:00Z'),
('ig_004','instagram','classical.mika','Mika Classical','Classical pianist, composer and concert creator with piano performance reels.','JP','https://www.instagram.com/classical.mika/','https://api.dicebear.com/8.x/initials/svg?seed=Mika%20Classical',1200000,700,857,0.031,'mgmt@mika-classical.example',1,34224,2976,'2026-06-06T00:00:00Z','JP','mixed','18-34','bio',37,'medium',100,'2026-06-06T12:00:00Z'),
('ig_005','instagram','strings.seoul','Strings Seoul','Violin and orchestra clips from Seoul, focused on classical strings content.','KR','https://www.instagram.com/strings.seoul/','https://api.dicebear.com/8.x/initials/svg?seed=Strings%20Seoul',640000,810,457,0.039,'collab@stringsseoul.example',0,22963,1997,'2026-06-06T00:00:00Z','KR','mixed','18-34','bio',47,'medium',87,'2026-06-06T12:00:00Z'),
('ig_006','instagram','guitar.room','Guitar Room','Acoustic guitarist creating music covers, practice clips and gear demos.','US','https://www.instagram.com/guitar.room/','https://api.dicebear.com/8.x/initials/svg?seed=Guitar%20Room',210000,620,150,0.044,NULL,0,8501,739,'2026-06-06T00:00:00Z','US','mixed','18-34',NULL,53,'low',76,'2026-06-06T12:00:00Z'),
('ig_007','instagram','pianobrasil','Piano Brasil','Brazilian pianist posting keyboard improvisation, lessons and live clips.','BR','https://www.instagram.com/pianobrasil/','https://api.dicebear.com/8.x/initials/svg?seed=Piano%20Brasil',52000,390,40,0.081,'contato@pianobrasil.example',0,3876,337,'2026-06-06T00:00:00Z','BR','mixed','18-34','bio',97,'low',88,'2026-06-06T12:00:00Z'),
('ig_008','instagram','singer.paris','Singer Paris','Vocalist and pop music creator sharing covers and studio sessions.','FR','https://www.instagram.com/singer.paris/','https://api.dicebear.com/8.x/initials/svg?seed=Singer%20Paris',280000,1000,200,0.035,'team@singerparis.example',1,9016,784,'2026-06-06T00:00:00Z','FR','mixed','18-34','bio',42,'medium',84,'2026-06-06T12:00:00Z'),
('ig_009','instagram','china.piano.lab','China Piano Lab','钢琴教学、古典曲目解析和音乐学习内容。','CN','https://www.instagram.com/china.piano.lab/','https://api.dicebear.com/8.x/initials/svg?seed=China%20Piano%20Lab',97000,280,69,0.049,NULL,0,4372,380,'2026-06-06T00:00:00Z','CN','mixed','18-34',NULL,59,'low',78,'2026-06-06T12:00:00Z'),
('ig_010','instagram','micro.pianist','Micro Pianist','Small but high-engagement pianist creator for niche piano education audiences.','US','https://www.instagram.com/micro.pianist/','https://api.dicebear.com/8.x/initials/svg?seed=Micro%20Pianist',18500,220,40,0.096,'collab@micropianist.example',0,1634,142,'2026-06-06T00:00:00Z','US','mixed','18-34','bio',100,'low',88,'2026-06-06T12:00:00Z');

INSERT INTO creator_categories (creator_id, category) VALUES
('ig_001','music'),('ig_002','music'),('ig_003','music'),('ig_004','music'),('ig_005','music'),('ig_006','music'),('ig_007','music'),('ig_008','music'),('ig_009','music'),('ig_010','music');

INSERT INTO creator_tags (creator_id, tag) VALUES
('ig_001','piano'),('ig_001','pianist'),('ig_001','classical'),('ig_001','keyboard'),
('ig_002','violin'),('ig_002','violinist'),('ig_002','strings'),('ig_002','classical'),
('ig_003','piano'),('ig_003','keyboard'),('ig_003','jazz'),('ig_003','tutorial'),
('ig_004','classical'),('ig_004','piano'),('ig_004','composer'),
('ig_005','violin'),('ig_005','strings'),('ig_005','orchestra'),
('ig_006','guitar'),('ig_006','guitarist'),('ig_006','acoustic'),
('ig_007','piano'),('ig_007','keyboard'),('ig_007','latin'),
('ig_008','singer'),('ig_008','vocal'),('ig_008','pop'),
('ig_009','钢琴'),('ig_009','piano'),('ig_009','classical'),('ig_009','education'),
('ig_010','piano'),('ig_010','pianist');

INSERT INTO creator_sources (id, creator_id, source_name, source_url, raw_payload, fetched_at) VALUES
('src_001','ig_001','seed','manual seed',NULL,'2026-06-06T12:00:00Z'),
('src_002','ig_002','seed','manual seed',NULL,'2026-06-06T12:00:00Z'),
('src_003','ig_003','seed','manual seed',NULL,'2026-06-06T12:00:00Z'),
('src_004','ig_004','seed','manual seed',NULL,'2026-06-06T12:00:00Z'),
('src_005','ig_005','seed','manual seed',NULL,'2026-06-06T12:00:00Z'),
('src_006','ig_006','seed','manual seed',NULL,'2026-06-06T12:00:00Z'),
('src_007','ig_007','seed','manual seed',NULL,'2026-06-06T12:00:00Z'),
('src_008','ig_008','seed','manual seed',NULL,'2026-06-06T12:00:00Z'),
('src_009','ig_009','seed','manual seed',NULL,'2026-06-06T12:00:00Z'),
('src_010','ig_010','seed','manual seed',NULL,'2026-06-06T12:00:00Z');
