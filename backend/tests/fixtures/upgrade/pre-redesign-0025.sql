-- Bike Log pre-redesign-0025 (schema revision 0025), demo/sample data made by that version's own code.
BEGIN TRANSACTION;
CREATE TABLE alembic_version (
	version_num VARCHAR(32) NOT NULL, 
	CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);
INSERT INTO "alembic_version" VALUES('0025');
CREATE TABLE app_setting (
	"key" VARCHAR(64) NOT NULL, 
	value TEXT NOT NULL, 
	PRIMARY KEY ("key")
);
INSERT INTO "app_setting" VALUES('sample_data','1');
CREATE TABLE bike (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	name TEXT NOT NULL, 
	maker TEXT, 
	model TEXT, 
	year INTEGER, 
	status VARCHAR(16) NOT NULL, 
	strava_gear_id VARCHAR(32), 
	notes TEXT, 
	created_at VARCHAR(20) NOT NULL, 
	updated_at VARCHAR(20) NOT NULL, purchase_price_cents INTEGER, purchase_date VARCHAR(10), shifting VARCHAR(12), shop TEXT, deleted_at VARCHAR(20), 
	PRIMARY KEY (id), 
	CONSTRAINT ck_bike_status CHECK (status IN ('ACTIVE','RETIRED')), 
	UNIQUE (name), 
	UNIQUE (strava_gear_id), 
	UNIQUE (uuid)
);
INSERT INTO "bike" VALUES(1,'aa44f747-d2e4-4979-8b26-bd31c7de4b8f','Aurora SL','Sample','Aurora SL',2026,'ACTIVE',NULL,'Sample data (made up). Settings → Fresh start removes it.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',249900,'2026-02-27',NULL,NULL,NULL);
INSERT INTO "bike" VALUES(2,'03943986-b5b2-4439-a0ab-4b1d664ecbb0','Winter Allroad','Sample','Allroad',2023,'ACTIVE',NULL,'Sample data (made up). Settings → Fresh start removes it.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,'MECHANICAL',NULL,NULL);
CREATE TABLE change_log (
	id INTEGER NOT NULL, 
	changed_at VARCHAR(20) NOT NULL, 
	bike_id INTEGER, 
	component_id INTEGER, 
	action VARCHAR(16) NOT NULL, 
	field VARCHAR(64), 
	old_value TEXT, 
	new_value TEXT, 
	source VARCHAR(32) NOT NULL, 
	via VARCHAR(64), 
	PRIMARY KEY (id), 
	CONSTRAINT ck_change_log_target CHECK (bike_id IS NOT NULL OR component_id IS NOT NULL)
);
INSERT INTO "change_log" VALUES(1,'2026-12-08T16:46:49Z',1,NULL,'CREATED',NULL,NULL,'Aurora SL','SAMPLE','demo');
INSERT INTO "change_log" VALUES(2,'2026-12-08T16:46:49Z',NULL,1,'CREATED',NULL,NULL,'Frame and fork Aurora SL frame','SAMPLE','demo');
INSERT INTO "change_log" VALUES(3,'2026-12-08T16:46:49Z',1,1,'INSTALLED',NULL,NULL,'Aurora SL (frame) from 2026-02-27','SAMPLE','demo');
INSERT INTO "change_log" VALUES(4,'2026-12-08T16:46:49Z',2,NULL,'CREATED',NULL,NULL,'Winter Allroad','SAMPLE','demo');
INSERT INTO "change_log" VALUES(5,'2026-12-08T16:46:49Z',NULL,2,'CREATED',NULL,NULL,'Frame and fork Winter Allroad frame','SAMPLE','demo');
INSERT INTO "change_log" VALUES(6,'2026-12-08T16:46:49Z',2,2,'INSTALLED',NULL,NULL,'Winter Allroad (frame) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(7,'2026-12-08T16:46:49Z',NULL,3,'CREATED',NULL,NULL,'Front wheel DT Swiss ARC 1400 front (Aurora SL)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(8,'2026-12-08T16:46:49Z',NULL,4,'CREATED',NULL,NULL,'Rear wheel DT Swiss ARC 1400 rear (Aurora SL)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(9,'2026-12-08T16:46:49Z',NULL,4,'CHANGED','history before tracking','unknown','recorded','SAMPLE','demo');
INSERT INTO "change_log" VALUES(10,'2026-12-08T16:46:49Z',1,3,'INSTALLED',NULL,NULL,'Aurora SL (front wheel) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(11,'2026-12-08T16:46:49Z',NULL,5,'CREATED',NULL,NULL,'Tire GP5000 32 mm front (Aurora SL)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(12,'2026-12-08T16:46:49Z',NULL,5,'INSTALLED',NULL,NULL,'DT Swiss ARC 1400 front (Aurora SL) (tire) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(13,'2026-12-08T16:46:49Z',NULL,6,'CREATED',NULL,NULL,'Inner tube tube front (Aurora SL)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(14,'2026-12-08T16:46:49Z',NULL,6,'INSTALLED',NULL,NULL,'DT Swiss ARC 1400 front (Aurora SL) (tube) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(15,'2026-12-08T16:46:49Z',1,4,'INSTALLED',NULL,NULL,'Aurora SL (rear wheel) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(16,'2026-12-08T16:46:49Z',NULL,7,'CREATED',NULL,NULL,'Tire GP5000 32 mm rear (Aurora SL)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(17,'2026-12-08T16:46:49Z',NULL,7,'INSTALLED',NULL,NULL,'DT Swiss ARC 1400 rear (Aurora SL) (tire) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(18,'2026-12-08T16:46:49Z',NULL,8,'CREATED',NULL,NULL,'Inner tube tube rear (Aurora SL)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(19,'2026-12-08T16:46:49Z',NULL,8,'INSTALLED',NULL,NULL,'DT Swiss ARC 1400 rear (Aurora SL) (tube) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(20,'2026-12-08T16:46:49Z',NULL,9,'CREATED',NULL,NULL,'Front wheel Alloy front (Winter Allroad)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(21,'2026-12-08T16:46:49Z',NULL,10,'CREATED',NULL,NULL,'Rear wheel Alloy rear (Winter Allroad)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(22,'2026-12-08T16:46:49Z',2,9,'INSTALLED',NULL,NULL,'Winter Allroad (front wheel) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(23,'2026-12-08T16:46:49Z',NULL,11,'CREATED',NULL,NULL,'Tire GP5000 32 mm front (Winter Allroad)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(24,'2026-12-08T16:46:49Z',NULL,11,'INSTALLED',NULL,NULL,'Alloy front (Winter Allroad) (tire) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(25,'2026-12-08T16:46:49Z',NULL,12,'CREATED',NULL,NULL,'Inner tube tube front (Winter Allroad)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(26,'2026-12-08T16:46:49Z',NULL,12,'INSTALLED',NULL,NULL,'Alloy front (Winter Allroad) (tube) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(27,'2026-12-08T16:46:49Z',2,10,'INSTALLED',NULL,NULL,'Winter Allroad (rear wheel) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(28,'2026-12-08T16:46:49Z',NULL,13,'CREATED',NULL,NULL,'Tire GP5000 32 mm rear (Winter Allroad)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(29,'2026-12-08T16:46:49Z',NULL,13,'INSTALLED',NULL,NULL,'Alloy rear (Winter Allroad) (tire) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(30,'2026-12-08T16:46:49Z',NULL,14,'CREATED',NULL,NULL,'Inner tube tube rear (Winter Allroad)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(31,'2026-12-08T16:46:49Z',NULL,14,'INSTALLED',NULL,NULL,'Alloy rear (Winter Allroad) (tube) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(32,'2026-12-08T16:46:49Z',NULL,15,'CREATED',NULL,NULL,'Wheelset DT Swiss ARC 1400 wheelset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(33,'2026-12-08T16:46:49Z',1,3,'REMOVED',NULL,'Aurora SL (front wheel)','on 2026-08-20 · moved','SAMPLE','demo');
INSERT INTO "change_log" VALUES(34,'2026-12-08T16:46:49Z',1,4,'REMOVED',NULL,'Aurora SL (rear wheel)','on 2026-08-20 · moved','SAMPLE','demo');
INSERT INTO "change_log" VALUES(35,'2026-12-08T16:46:49Z',1,15,'INSTALLED',NULL,NULL,'Aurora SL (wheelset) from 2026-08-20','SAMPLE','demo');
INSERT INTO "change_log" VALUES(36,'2026-12-08T16:46:49Z',NULL,3,'INSTALLED',NULL,NULL,'DT Swiss ARC 1400 wheelset (front wheel) from 2026-08-20','SAMPLE','demo');
INSERT INTO "change_log" VALUES(37,'2026-12-08T16:46:49Z',NULL,4,'INSTALLED',NULL,NULL,'DT Swiss ARC 1400 wheelset (rear wheel) from 2026-08-20','SAMPLE','demo');
INSERT INTO "change_log" VALUES(38,'2026-12-08T16:46:49Z',NULL,16,'CREATED',NULL,NULL,'Shifters Ultegra Di2 levers','SAMPLE','demo');
INSERT INTO "change_log" VALUES(39,'2026-12-08T16:46:49Z',1,16,'INSTALLED',NULL,NULL,'Aurora SL (shifters) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(40,'2026-12-08T16:46:49Z',NULL,17,'CREATED',NULL,NULL,'Front derailleur Ultegra front derailleur','SAMPLE','demo');
INSERT INTO "change_log" VALUES(41,'2026-12-08T16:46:49Z',1,17,'INSTALLED',NULL,NULL,'Aurora SL (front derailleur) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(42,'2026-12-08T16:46:49Z',NULL,18,'CREATED',NULL,NULL,'Rear derailleur Ultegra rear derailleur','SAMPLE','demo');
INSERT INTO "change_log" VALUES(43,'2026-12-08T16:46:49Z',1,18,'INSTALLED',NULL,NULL,'Aurora SL (rear derailleur) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(44,'2026-12-08T16:46:49Z',NULL,19,'CREATED',NULL,NULL,'Pulley wheel Ultegra upper pulley (guide)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(45,'2026-12-08T16:46:49Z',NULL,19,'INSTALLED',NULL,NULL,'Ultegra rear derailleur (pulley upper) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(46,'2026-12-08T16:46:49Z',NULL,20,'CREATED',NULL,NULL,'Pulley wheel Ultegra lower pulley (tension)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(47,'2026-12-08T16:46:49Z',NULL,20,'INSTALLED',NULL,NULL,'Ultegra rear derailleur (pulley lower) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(48,'2026-12-08T16:46:49Z',NULL,21,'CREATED',NULL,NULL,'Crankset Ultegra crankset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(49,'2026-12-08T16:46:49Z',1,21,'INSTALLED',NULL,NULL,'Aurora SL (crankset) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(50,'2026-12-08T16:46:49Z',NULL,22,'CREATED',NULL,NULL,'Chainring Ultegra outer chainring 52T','SAMPLE','demo');
INSERT INTO "change_log" VALUES(51,'2026-12-08T16:46:49Z',NULL,22,'INSTALLED',NULL,NULL,'Ultegra crankset (chainring outer) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(52,'2026-12-08T16:46:49Z',NULL,23,'CREATED',NULL,NULL,'Chainring Ultegra inner chainring 36T','SAMPLE','demo');
INSERT INTO "change_log" VALUES(53,'2026-12-08T16:46:49Z',NULL,23,'INSTALLED',NULL,NULL,'Ultegra crankset (chainring inner) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(54,'2026-12-08T16:46:49Z',NULL,24,'CREATED',NULL,NULL,'Bottom bracket Ultegra bottom bracket','SAMPLE','demo');
INSERT INTO "change_log" VALUES(55,'2026-12-08T16:46:49Z',1,24,'INSTALLED',NULL,NULL,'Aurora SL (bottom bracket) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(56,'2026-12-08T16:46:49Z',NULL,25,'CREATED',NULL,NULL,'Cassette Ultegra cassette 11-34','SAMPLE','demo');
INSERT INTO "change_log" VALUES(57,'2026-12-08T16:46:49Z',NULL,25,'INSTALLED',NULL,NULL,'DT Swiss ARC 1400 rear (Aurora SL) (cassette) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(58,'2026-12-08T16:46:49Z',NULL,26,'CREATED',NULL,NULL,'Chain Ultegra chain','SAMPLE','demo');
INSERT INTO "change_log" VALUES(59,'2026-12-08T16:46:49Z',1,26,'INSTALLED',NULL,NULL,'Aurora SL (chain) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(60,'2026-12-08T16:46:49Z',NULL,26,'CHANGED','chain rotation of bike',NULL,'Aurora SL','SAMPLE','demo');
INSERT INTO "change_log" VALUES(61,'2026-12-08T16:46:49Z',NULL,27,'CREATED',NULL,NULL,'Quick link Ultegra quick link','SAMPLE','demo');
INSERT INTO "change_log" VALUES(62,'2026-12-08T16:46:49Z',NULL,27,'INSTALLED',NULL,NULL,'Ultegra chain (quick link) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(63,'2026-12-08T16:46:49Z',NULL,28,'CREATED',NULL,NULL,'Brake circuit (hydraulic) Ultegra front brake','SAMPLE','demo');
INSERT INTO "change_log" VALUES(64,'2026-12-08T16:46:49Z',1,28,'INSTALLED',NULL,NULL,'Aurora SL (front brake) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(65,'2026-12-08T16:46:49Z',NULL,29,'CREATED',NULL,NULL,'Brake circuit (hydraulic) Ultegra rear brake','SAMPLE','demo');
INSERT INTO "change_log" VALUES(66,'2026-12-08T16:46:49Z',1,29,'INSTALLED',NULL,NULL,'Aurora SL (rear brake) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(67,'2026-12-08T16:46:49Z',NULL,30,'CREATED',NULL,NULL,'Brake pads Ultegra front pads','SAMPLE','demo');
INSERT INTO "change_log" VALUES(68,'2026-12-08T16:46:49Z',1,30,'INSTALLED',NULL,NULL,'Aurora SL (front pads) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(69,'2026-12-08T16:46:49Z',NULL,31,'CREATED',NULL,NULL,'Brake pads Ultegra rear pads','SAMPLE','demo');
INSERT INTO "change_log" VALUES(70,'2026-12-08T16:46:49Z',1,31,'INSTALLED',NULL,NULL,'Aurora SL (rear pads) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(71,'2026-12-08T16:46:49Z',NULL,32,'CREATED',NULL,NULL,'Brake rotor Ultegra front rotor 160 mm','SAMPLE','demo');
INSERT INTO "change_log" VALUES(72,'2026-12-08T16:46:49Z',NULL,32,'INSTALLED',NULL,NULL,'DT Swiss ARC 1400 front (Aurora SL) (rotor) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(73,'2026-12-08T16:46:49Z',NULL,33,'CREATED',NULL,NULL,'Brake rotor Ultegra rear rotor 140 mm','SAMPLE','demo');
INSERT INTO "change_log" VALUES(74,'2026-12-08T16:46:49Z',NULL,33,'INSTALLED',NULL,NULL,'DT Swiss ARC 1400 rear (Aurora SL) (rotor) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(75,'2026-12-08T16:46:49Z',NULL,34,'CREATED',NULL,NULL,'Battery (Di2/AXS) Ultegra Di2 battery','SAMPLE','demo');
INSERT INTO "change_log" VALUES(76,'2026-12-08T16:46:49Z',1,34,'INSTALLED',NULL,NULL,'Aurora SL (battery) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(77,'2026-12-08T16:46:49Z',NULL,22,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(78,'2026-12-08T16:46:49Z',NULL,32,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(79,'2026-12-08T16:46:49Z',NULL,26,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(80,'2026-12-08T16:46:49Z',NULL,28,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(81,'2026-12-08T16:46:49Z',NULL,19,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(82,'2026-12-08T16:46:49Z',NULL,29,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(83,'2026-12-08T16:46:49Z',NULL,16,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(84,'2026-12-08T16:46:49Z',NULL,23,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(85,'2026-12-08T16:46:49Z',NULL,33,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(86,'2026-12-08T16:46:49Z',NULL,20,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(87,'2026-12-08T16:46:49Z',NULL,30,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(88,'2026-12-08T16:46:49Z',NULL,31,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(89,'2026-12-08T16:46:49Z',NULL,24,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(90,'2026-12-08T16:46:49Z',NULL,34,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(91,'2026-12-08T16:46:49Z',NULL,17,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(92,'2026-12-08T16:46:49Z',NULL,27,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(93,'2026-12-08T16:46:49Z',NULL,21,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(94,'2026-12-08T16:46:49Z',NULL,25,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(95,'2026-12-08T16:46:49Z',NULL,18,'CHANGED','bought in bundle',NULL,'Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(96,'2026-12-08T16:46:49Z',NULL,35,'CREATED',NULL,NULL,'Shifters GRX levers','SAMPLE','demo');
INSERT INTO "change_log" VALUES(97,'2026-12-08T16:46:49Z',2,35,'INSTALLED',NULL,NULL,'Winter Allroad (shifters) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(98,'2026-12-08T16:46:49Z',NULL,36,'CREATED',NULL,NULL,'Rear derailleur GRX rear derailleur','SAMPLE','demo');
INSERT INTO "change_log" VALUES(99,'2026-12-08T16:46:49Z',2,36,'INSTALLED',NULL,NULL,'Winter Allroad (rear derailleur) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(100,'2026-12-08T16:46:49Z',NULL,37,'CREATED',NULL,NULL,'Pulley wheel GRX upper pulley (guide)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(101,'2026-12-08T16:46:49Z',NULL,37,'INSTALLED',NULL,NULL,'GRX rear derailleur (pulley upper) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(102,'2026-12-08T16:46:49Z',NULL,38,'CREATED',NULL,NULL,'Pulley wheel GRX lower pulley (tension)','SAMPLE','demo');
INSERT INTO "change_log" VALUES(103,'2026-12-08T16:46:49Z',NULL,38,'INSTALLED',NULL,NULL,'GRX rear derailleur (pulley lower) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(104,'2026-12-08T16:46:49Z',NULL,39,'CREATED',NULL,NULL,'Crankset GRX crankset','SAMPLE','demo');
INSERT INTO "change_log" VALUES(105,'2026-12-08T16:46:49Z',2,39,'INSTALLED',NULL,NULL,'Winter Allroad (crankset) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(106,'2026-12-08T16:46:49Z',NULL,40,'CREATED',NULL,NULL,'Chainring GRX chainring 40T','SAMPLE','demo');
INSERT INTO "change_log" VALUES(107,'2026-12-08T16:46:49Z',NULL,40,'INSTALLED',NULL,NULL,'GRX crankset (chainring outer) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(108,'2026-12-08T16:46:49Z',NULL,41,'CREATED',NULL,NULL,'Bottom bracket GRX bottom bracket','SAMPLE','demo');
INSERT INTO "change_log" VALUES(109,'2026-12-08T16:46:49Z',2,41,'INSTALLED',NULL,NULL,'Winter Allroad (bottom bracket) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(110,'2026-12-08T16:46:49Z',NULL,42,'CREATED',NULL,NULL,'Cassette GRX cassette 10-45','SAMPLE','demo');
INSERT INTO "change_log" VALUES(111,'2026-12-08T16:46:49Z',NULL,42,'INSTALLED',NULL,NULL,'Alloy rear (Winter Allroad) (cassette) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(112,'2026-12-08T16:46:49Z',NULL,43,'CREATED',NULL,NULL,'Chain GRX chain','SAMPLE','demo');
INSERT INTO "change_log" VALUES(113,'2026-12-08T16:46:49Z',2,43,'INSTALLED',NULL,NULL,'Winter Allroad (chain) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(114,'2026-12-08T16:46:49Z',NULL,43,'CHANGED','chain rotation of bike',NULL,'Winter Allroad','SAMPLE','demo');
INSERT INTO "change_log" VALUES(115,'2026-12-08T16:46:49Z',NULL,44,'CREATED',NULL,NULL,'Quick link GRX quick link','SAMPLE','demo');
INSERT INTO "change_log" VALUES(116,'2026-12-08T16:46:49Z',NULL,44,'INSTALLED',NULL,NULL,'GRX chain (quick link) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(117,'2026-12-08T16:46:49Z',NULL,45,'CREATED',NULL,NULL,'Brake circuit (hydraulic) GRX front brake','SAMPLE','demo');
INSERT INTO "change_log" VALUES(118,'2026-12-08T16:46:49Z',2,45,'INSTALLED',NULL,NULL,'Winter Allroad (front brake) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(119,'2026-12-08T16:46:49Z',NULL,46,'CREATED',NULL,NULL,'Brake circuit (hydraulic) GRX rear brake','SAMPLE','demo');
INSERT INTO "change_log" VALUES(120,'2026-12-08T16:46:49Z',2,46,'INSTALLED',NULL,NULL,'Winter Allroad (rear brake) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(121,'2026-12-08T16:46:49Z',NULL,47,'CREATED',NULL,NULL,'Brake pads GRX front pads','SAMPLE','demo');
INSERT INTO "change_log" VALUES(122,'2026-12-08T16:46:49Z',2,47,'INSTALLED',NULL,NULL,'Winter Allroad (front pads) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(123,'2026-12-08T16:46:49Z',NULL,48,'CREATED',NULL,NULL,'Brake pads GRX rear pads','SAMPLE','demo');
INSERT INTO "change_log" VALUES(124,'2026-12-08T16:46:49Z',2,48,'INSTALLED',NULL,NULL,'Winter Allroad (rear pads) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(125,'2026-12-08T16:46:49Z',NULL,49,'CREATED',NULL,NULL,'Brake rotor GRX front rotor 160 mm','SAMPLE','demo');
INSERT INTO "change_log" VALUES(126,'2026-12-08T16:46:49Z',NULL,49,'INSTALLED',NULL,NULL,'Alloy front (Winter Allroad) (rotor) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(127,'2026-12-08T16:46:49Z',NULL,50,'CREATED',NULL,NULL,'Brake rotor GRX rear rotor 160 mm','SAMPLE','demo');
INSERT INTO "change_log" VALUES(128,'2026-12-08T16:46:49Z',NULL,50,'INSTALLED',NULL,NULL,'Alloy rear (Winter Allroad) (rotor) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(129,'2026-12-08T16:46:49Z',NULL,51,'CREATED',NULL,NULL,'Shift cable GRX rear shift cable','SAMPLE','demo');
INSERT INTO "change_log" VALUES(130,'2026-12-08T16:46:49Z',2,51,'INSTALLED',NULL,NULL,'Winter Allroad (shift cable rear) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(131,'2026-12-08T16:46:49Z',NULL,52,'CREATED',NULL,NULL,'Shift housing GRX rear shift housing','SAMPLE','demo');
INSERT INTO "change_log" VALUES(132,'2026-12-08T16:46:49Z',2,52,'INSTALLED',NULL,NULL,'Winter Allroad (shift housing rear) from 2026-08-19','SAMPLE','demo');
INSERT INTO "change_log" VALUES(133,'2026-12-08T16:46:49Z',NULL,53,'CREATED',NULL,NULL,'Inner tube Sample Road tube 700×28-32','SAMPLE','demo');
INSERT INTO "change_log" VALUES(134,'2026-12-08T16:46:49Z',NULL,8,'REMOVED',NULL,'DT Swiss ARC 1400 rear (Aurora SL) (tube)','on 2026-08-22T10:00:00Z · Awaiting inspection or repair','SAMPLE','demo');
INSERT INTO "change_log" VALUES(135,'2026-12-08T16:46:49Z',NULL,8,'CHANGED','state when not installed','Stored as a reusable spare','Awaiting inspection or repair','SAMPLE','demo');
INSERT INTO "change_log" VALUES(136,'2026-12-08T16:46:49Z',NULL,53,'INSTALLED',NULL,NULL,'DT Swiss ARC 1400 rear (Aurora SL) (tube) from 2026-08-22T10:00:00Z','SAMPLE','demo');
CREATE TABLE "component" (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	component_type VARCHAR(32) NOT NULL, 
	label TEXT NOT NULL, 
	product_id INTEGER, 
	serial_number TEXT, 
	prior_usage VARCHAR(16) NOT NULL, 
	purchase_date VARCHAR(10), 
	price_cents INTEGER, 
	status VARCHAR(16) NOT NULL, 
	retired_on VARCHAR(10), 
	retire_reason TEXT, 
	notes TEXT, 
	created_at VARCHAR(20) NOT NULL, 
	updated_at VARCHAR(20) NOT NULL, specs_json TEXT DEFAULT '{}' NOT NULL, disposition VARCHAR(20) DEFAULT 'STORED' NOT NULL, disposition_on VARCHAR(10), purchase_session_id INTEGER, from_stock_txn_id INTEGER, storage_location TEXT, tire_setup VARCHAR(12), bundle_id INTEGER REFERENCES purchase_bundle (id), pressure_note TEXT, mark TEXT, rotation_bike_id INTEGER REFERENCES bike (id), warranty_until VARCHAR(10), shop TEXT, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_component_prior_usage CHECK (prior_usage IN ('NEW','RECORDED','UNKNOWN')), 
	CONSTRAINT ck_component_status CHECK (status IN ('ACTIVE','RETIRED')), 
	FOREIGN KEY(product_id) REFERENCES product (id), 
	UNIQUE (uuid)
);
INSERT INTO "component" VALUES(1,'a2b6f034-f561-4d96-adcb-ec367f63be32','FRAME','Aurora SL frame',NULL,NULL,'RECORDED',NULL,NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(2,'7a045a5c-dbc2-412f-85aa-869dc49a8264','FRAME','Winter Allroad frame',NULL,NULL,'RECORDED',NULL,NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(3,'51261fcf-d30e-4cf4-8431-e36b24fa5fe5','FRONT_WHEEL','DT Swiss ARC 1400 front (Aurora SL)',NULL,NULL,'NEW','2026-08-11',NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,NULL,NULL,'TUBE',NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(4,'cf316fae-f072-4c5d-a97b-ef1b67a15af0','REAR_WHEEL','DT Swiss ARC 1400 rear (Aurora SL)',NULL,NULL,'RECORDED','2026-08-11',NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,NULL,NULL,'TUBE',NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(5,'da83c206-8d76-42ea-97c5-e4fbc8bda6d8','TIRE','GP5000 32 mm front (Aurora SL)',NULL,NULL,'NEW','2026-08-11',NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(6,'2e4fa492-2b7d-4493-90ed-f611902d6171','INNER_TUBE','tube front (Aurora SL)',NULL,NULL,'NEW','2026-08-11',NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(7,'8662a3a5-b4b0-422c-a851-25d6978aae94','TIRE','GP5000 32 mm rear (Aurora SL)',NULL,NULL,'NEW','2026-08-11',NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(8,'eb9239d0-a4b2-472c-a888-61308caa9758','INNER_TUBE','tube rear (Aurora SL)',NULL,NULL,'NEW','2026-08-11',NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','AWAITING_SERVICE','2026-08-22',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(9,'f7a53726-4389-43e9-96b5-15c09ebc6d81','FRONT_WHEEL','Alloy front (Winter Allroad)',NULL,NULL,'NEW','2026-08-11',NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,NULL,NULL,'TUBE',NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(10,'39f7bc5f-0339-4192-8e6b-948aba90d24e','REAR_WHEEL','Alloy rear (Winter Allroad)',NULL,NULL,'NEW','2026-08-11',NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,NULL,NULL,'TUBE',NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(11,'abcd47f4-d676-4e73-be0f-f8d9fb73ae35','TIRE','GP5000 32 mm front (Winter Allroad)',NULL,NULL,'NEW','2026-08-11',NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(12,'142d0e12-4e46-4fa8-8e21-cf3ab851a608','INNER_TUBE','tube front (Winter Allroad)',NULL,NULL,'NEW','2026-08-11',NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(13,'96de7129-4d5a-4f4b-a4b6-1bd0cb25e06d','TIRE','GP5000 32 mm rear (Winter Allroad)',NULL,NULL,'NEW','2026-08-11',NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(14,'0935ac8f-0371-4a5a-8e86-58f28ae154ee','INNER_TUBE','tube rear (Winter Allroad)',NULL,NULL,'NEW','2026-08-11',NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(15,'04b79040-dd4b-4ee0-a4bb-3c62e4e1f147','WHEELSET','DT Swiss ARC 1400 wheelset',NULL,NULL,'NEW',NULL,NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(16,'a9fb0d7d-773d-4bc2-b76d-421e4fb58596','SHIFTERS','Ultegra Di2 levers',1,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(17,'b0463a3d-54c9-4560-9bb0-74aba3a2cdb7','FRONT_DERAILLEUR','Ultegra front derailleur',2,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(18,'5f11f337-b4a1-4e9a-b242-93a5d227bc07','REAR_DERAILLEUR','Ultegra rear derailleur',3,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(19,'a8417bbf-8332-48c7-9245-c530a1e546b2','PULLEY_WHEEL','Ultegra upper pulley (guide)',4,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(20,'849fabb4-5691-4cf1-b2ba-f33d369de657','PULLEY_WHEEL','Ultegra lower pulley (tension)',5,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(21,'b194c1a8-c53c-4520-915e-59383f9332c3','CRANKSET','Ultegra crankset',6,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(22,'0a0afb30-39a9-4a6d-9520-0a62ec4f7a44','CHAINRING','Ultegra outer chainring 52T',7,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(23,'4d696d05-7923-4314-9f5c-de3fa127414d','CHAINRING','Ultegra inner chainring 36T',8,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(24,'548136be-d5ad-4a55-929f-2d1e512659cb','BOTTOM_BRACKET','Ultegra bottom bracket',9,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(25,'46bf9b08-3895-4b47-83e8-7d69cb6a2fc4','CASSETTE','Ultegra cassette 11-34',10,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(26,'9a9cad88-57eb-4264-891d-144c2e8920c7','CHAIN','Ultegra chain',11,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,1,NULL,NULL);
INSERT INTO "component" VALUES(27,'23219620-cf05-4aa5-b4e9-adb15e08bb21','QUICK_LINK','Ultegra quick link',12,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(28,'d6a313a8-d967-4bc5-a88b-e96426a78c6d','BRAKE_CIRCUIT','Ultegra front brake',13,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(29,'f8b8cf82-5890-4290-bdf7-27bd8079c844','BRAKE_CIRCUIT','Ultegra rear brake',14,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(30,'f3df8c77-050d-4143-8b69-7208bfbc731e','BRAKE_PADS','Ultegra front pads',15,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(31,'58e34f0d-72dc-42ee-8f3b-2a5123a24afb','BRAKE_PADS','Ultegra rear pads',15,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(32,'22793abb-2796-4fd0-9d01-ab987e5be4df','BRAKE_ROTOR','Ultegra front rotor 160 mm',16,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(33,'63a53503-6831-46cd-89fe-e194a5c43790','BRAKE_ROTOR','Ultegra rear rotor 140 mm',17,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(34,'8e3065c0-cca6-402b-a116-bbedc28807d4','BATTERY','Ultegra Di2 battery',18,NULL,'NEW','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,1,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(35,'4f823624-c374-42ea-9d5b-eb56a2e42737','SHIFTERS','GRX levers',19,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(36,'32a0fcfd-c118-4fb6-963b-9d073a930d6b','REAR_DERAILLEUR','GRX rear derailleur',20,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(37,'b34d1f4f-306e-4ec6-b3b5-783ed1bea55a','PULLEY_WHEEL','GRX upper pulley (guide)',21,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(38,'4d6cc0b8-5541-4637-b325-b4b72df3ed85','PULLEY_WHEEL','GRX lower pulley (tension)',22,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(39,'f6be7592-2f58-44c1-8694-42f478d5781f','CRANKSET','GRX crankset',23,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(40,'5a0ab69c-7cc7-43d2-a40e-a270bed80a5e','CHAINRING','GRX chainring 40T',24,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(41,'8e95f2dd-de6d-4c06-82a4-fb7a0221e813','BOTTOM_BRACKET','GRX bottom bracket',9,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(42,'9d8286a7-84dd-4219-89f6-2f8042e65a1f','CASSETTE','GRX cassette 10-45',25,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(43,'4bdcc136-a0f3-4b31-be99-ba313b0f20dc','CHAIN','GRX chain',11,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,2,NULL,NULL);
INSERT INTO "component" VALUES(44,'df75eb9c-7d4b-4702-9943-8a9d4d1cd79d','QUICK_LINK','GRX quick link',12,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(45,'af8bdb30-d969-47e9-b574-f349ac36597b','BRAKE_CIRCUIT','GRX front brake',26,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(46,'5b973c79-fa30-47e8-b65a-54c76a3bc813','BRAKE_CIRCUIT','GRX rear brake',27,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(47,'7d2a833a-234d-4aae-aafc-6b7be662a82b','BRAKE_PADS','GRX front pads',15,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(48,'62110eb8-7a97-461d-b5fc-865f8671fa86','BRAKE_PADS','GRX rear pads',15,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(49,'6ed31a9c-e5d1-4880-96fe-9087594752cb','BRAKE_ROTOR','GRX front rotor 160 mm',28,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(50,'b93d8bea-59a0-4a32-bdfe-c0cb2457f1b6','BRAKE_ROTOR','GRX rear rotor 160 mm',28,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(51,'0105b5e7-431b-45cb-b665-a3c98256c40f','SHIFT_CABLE','GRX rear shift cable',29,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(52,'11da3919-45f4-43c4-97ff-021cad49024a','SHIFT_HOUSING','GRX rear shift housing',30,NULL,'UNKNOWN','2026-08-19',NULL,'ACTIVE',NULL,NULL,'Added with the groupset import: Shimano GRX RX820 mechanical · 1×12 · hydraulic disc','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "component" VALUES(53,'c48b4577-920b-43fc-8446-65db94ceee7b','INNER_TUBE','Sample Road tube 700×28-32',31,NULL,'NEW',NULL,NULL,'ACTIVE',NULL,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','{}','STORED',NULL,NULL,6,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
CREATE TABLE component_disposition (
	id INTEGER NOT NULL, 
	component_id INTEGER NOT NULL, 
	disposition VARCHAR(20) NOT NULL, 
	previous_disposition VARCHAR(20), 
	effective_on VARCHAR(10) NOT NULL, 
	note TEXT, 
	work_session_id INTEGER, 
	created_at VARCHAR(20) NOT NULL, 
	voided_at VARCHAR(20), 
	PRIMARY KEY (id), 
	FOREIGN KEY(component_id) REFERENCES component (id), 
	FOREIGN KEY(work_session_id) REFERENCES work_session (id)
);
INSERT INTO "component_disposition" VALUES(1,8,'AWAITING_SERVICE','STORED','2026-08-22','pinch flat',NULL,'2026-12-08T16:46:49Z',NULL);
CREATE TABLE consumable (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	kind VARCHAR(24) NOT NULL, 
	name TEXT NOT NULL, 
	maker TEXT, 
	unit VARCHAR(16) NOT NULL, 
	track_stock BOOLEAN NOT NULL, 
	notes TEXT, 
	created_at VARCHAR(20) NOT NULL, tracking_mode VARCHAR(8) DEFAULT 'BULK' NOT NULL, container_size FLOAT, component_type VARCHAR(32), product_id INTEGER, unit_note TEXT, storage_location TEXT, min_stock FLOAT, 
	PRIMARY KEY (id), 
	UNIQUE (name), 
	UNIQUE (uuid)
);
INSERT INTO "consumable" VALUES(1,'10ad5d50-a036-4ced-a410-dbace3d931bf','WAX','Hot wax (sample)',NULL,'g',1,NULL,'2026-12-08T16:46:49Z','BULK',NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "consumable" VALUES(2,'337b101d-41ee-45c0-9d3d-539e9ed551c9','WAX','Wax drip (sample)',NULL,'ml',0,NULL,'2026-12-08T16:46:49Z','BULK',NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO "consumable" VALUES(3,'90cb58cd-5b31-435d-b489-3a9009f5d3ef','PART','Inner tube — Sample Road tube 700×28-32',NULL,'tube',1,NULL,'2026-12-08T16:46:49Z','COUNTED',NULL,'INNER_TUBE',31,'one tube','Garage shelf',2.0);
CREATE TABLE "consumable_txn" (
	id INTEGER NOT NULL, 
	consumable_id INTEGER NOT NULL, 
	kind VARCHAR(16) NOT NULL, 
	qty FLOAT, 
	occurred_on VARCHAR(10) NOT NULL, 
	maintenance_event_id INTEGER, 
	cost_cents INTEGER, 
	note TEXT, 
	created_at VARCHAR(20) NOT NULL, 
	work_session_id INTEGER, 
	component_id INTEGER, 
	packages INTEGER, 
	voided_at VARCHAR(20), shop TEXT, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_consumable_txn_kind CHECK (kind IN ('PURCHASE','USE','RETURN','ADJUST')), 
	FOREIGN KEY(consumable_id) REFERENCES consumable (id), 
	FOREIGN KEY(maintenance_event_id) REFERENCES maintenance_event (id)
);
INSERT INTO "consumable_txn" VALUES(1,1,'PURCHASE',500.0,'2026-08-16',NULL,3999,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "consumable_txn" VALUES(2,3,'PURCHASE',3.0,'2026-08-16',NULL,2097,NULL,'2026-12-08T16:46:49Z',NULL,NULL,3,NULL,NULL);
INSERT INTO "consumable_txn" VALUES(3,1,'USE',30.0,'2026-08-19',1,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "consumable_txn" VALUES(4,2,'USE',NULL,'2026-09-05',4,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "consumable_txn" VALUES(5,1,'USE',30.0,'2026-09-20',5,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "consumable_txn" VALUES(6,3,'USE',1.0,'2026-08-22',NULL,NULL,'taken from stock to install','2026-12-08T16:46:49Z',NULL,53,NULL,NULL,NULL);
CREATE TABLE import_batch (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	source_kind VARCHAR(16) NOT NULL, 
	source_account VARCHAR(64) NOT NULL, 
	file_name TEXT, 
	file_sha256 VARCHAR(64), 
	status VARCHAR(16) NOT NULL, 
	rows_total INTEGER, 
	cursor_row INTEGER NOT NULL, 
	counts_json TEXT NOT NULL, 
	error TEXT, 
	started_at VARCHAR(20) NOT NULL, 
	finished_at VARCHAR(20), 
	PRIMARY KEY (id), 
	CONSTRAINT ck_import_status CHECK (status IN ('RUNNING','COMPLETED','FAILED')), 
	UNIQUE (uuid)
);
CREATE TABLE installation (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	component_id INTEGER NOT NULL, 
	bike_id INTEGER, 
	parent_component_id INTEGER, 
	slot VARCHAR(32) NOT NULL, 
	installed_at VARCHAR(20) NOT NULL, 
	installed_utc VARCHAR(20) NOT NULL, 
	removed_at VARCHAR(20), 
	removed_utc VARCHAR(20), 
	removal_reason TEXT, 
	note TEXT, 
	voided_at VARCHAR(20), 
	void_reason TEXT, 
	created_at VARCHAR(20) NOT NULL, removal_outcome VARCHAR(20), removal_undone_at VARCHAR(20), install_session_id INTEGER, removal_session_id INTEGER, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_installation_target CHECK ((bike_id IS NULL) <> (parent_component_id IS NULL)), 
	CONSTRAINT ck_installation_order CHECK (removed_utc IS NULL OR removed_utc > installed_utc), 
	FOREIGN KEY(bike_id) REFERENCES bike (id), 
	FOREIGN KEY(component_id) REFERENCES component (id), 
	FOREIGN KEY(parent_component_id) REFERENCES component (id), 
	UNIQUE (uuid)
);
INSERT INTO "installation" VALUES(1,'7567f905-0933-4a3a-937e-da0249919189',1,1,NULL,'FRAME','2026-02-27','2026-02-26T23:00:00Z',NULL,NULL,NULL,'Added with the bike (frame and fork are parts)',NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
INSERT INTO "installation" VALUES(2,'a2f5577f-9293-4661-be05-778099a18040',2,2,NULL,'FRAME','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,'Added with the bike (frame and fork are parts)',NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
INSERT INTO "installation" VALUES(3,'702e8f74-923d-411e-897a-29962ad4f650',3,1,NULL,'FRONT_WHEEL','2026-08-19','2026-08-18T22:00:00Z','2026-08-20','2026-08-19T22:00:00Z','put into a wheelset',NULL,NULL,NULL,'2026-12-08T16:46:49Z','MOVED',NULL,NULL,NULL);
INSERT INTO "installation" VALUES(4,'ed781efc-8d2f-446f-81cf-eb6e7f432b8c',5,NULL,3,'TIRE','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
INSERT INTO "installation" VALUES(5,'ed00624b-18c0-451a-ad78-3c63e24da149',6,NULL,3,'TUBE','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
INSERT INTO "installation" VALUES(6,'8a15bf75-d05c-457e-ab32-526c8a550a14',4,1,NULL,'REAR_WHEEL','2026-08-19','2026-08-18T22:00:00Z','2026-08-20','2026-08-19T22:00:00Z','put into a wheelset',NULL,NULL,NULL,'2026-12-08T16:46:49Z','MOVED',NULL,NULL,NULL);
INSERT INTO "installation" VALUES(7,'e99fa8ba-c317-47dc-b41f-1ece1616b972',7,NULL,4,'TIRE','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
INSERT INTO "installation" VALUES(8,'ed24b813-31f5-4726-812f-c1599c2a246b',8,NULL,4,'TUBE','2026-08-19','2026-08-18T22:00:00Z','2026-08-22T10:00:00Z','2026-08-22T10:00:00Z','pinch flat',NULL,NULL,NULL,'2026-12-08T16:46:49Z','AWAITING_SERVICE',NULL,NULL,NULL);
INSERT INTO "installation" VALUES(9,'4208f25f-f6f5-43b4-9045-951039df59e3',9,2,NULL,'FRONT_WHEEL','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
INSERT INTO "installation" VALUES(10,'0d5ea5a0-e9aa-4a49-b204-86e087ac0546',11,NULL,9,'TIRE','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
INSERT INTO "installation" VALUES(11,'dcc04fd1-b365-461a-8967-b0a8763e0e51',12,NULL,9,'TUBE','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
INSERT INTO "installation" VALUES(12,'29d73a46-75ca-4846-9423-4e5446ea6de4',10,2,NULL,'REAR_WHEEL','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
INSERT INTO "installation" VALUES(13,'1b4be9ea-808a-4604-a14a-3ede6cc9605f',13,NULL,10,'TIRE','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
INSERT INTO "installation" VALUES(14,'e1e209b5-676b-4e50-a1e1-792521c7cbe7',14,NULL,10,'TUBE','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
INSERT INTO "installation" VALUES(15,'1dbf8d63-dd91-4427-9133-ddf2388e7b38',15,1,NULL,'WHEELSET','2026-08-20','2026-08-19T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
INSERT INTO "installation" VALUES(16,'aa7bc6c4-d9ed-4f0b-94eb-4ce0e2a69695',3,NULL,15,'FRONT_WHEEL','2026-08-20','2026-08-19T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
INSERT INTO "installation" VALUES(17,'43dc6072-1abe-4fb3-98a2-07179f05c7f5',4,NULL,15,'REAR_WHEEL','2026-08-20','2026-08-19T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
INSERT INTO "installation" VALUES(18,'98e87e1e-7d21-4c3c-9548-fa3fc5463d24',16,1,NULL,'SHIFTERS','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(19,'e3837d79-5563-49d3-9bd5-61df3d094d9b',17,1,NULL,'FRONT_DERAILLEUR','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(20,'43b7badf-31c4-457b-a9b5-fc175809e11f',18,1,NULL,'REAR_DERAILLEUR','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(21,'dc3f57b3-e94a-43da-bc0a-cc1cd7a7910b',19,NULL,18,'PULLEY_UPPER','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(22,'ac9c6a1c-9e4a-4539-9a29-605a7f038f49',20,NULL,18,'PULLEY_LOWER','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(23,'f2ad0904-ad77-4ed6-8628-3ad99c88eb30',21,1,NULL,'CRANKSET','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(24,'00b48008-37b4-4a79-a1ba-944efc8bdd2e',22,NULL,21,'CHAINRING_OUTER','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(25,'87abebb9-cc8b-470f-a865-c5bf5266f742',23,NULL,21,'CHAINRING_INNER','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(26,'22f40d8e-3216-439b-b13a-6d43d29173d1',24,1,NULL,'BOTTOM_BRACKET','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(27,'e00afb28-8ed2-4937-ba79-5806649ce4ae',25,NULL,4,'CASSETTE','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(28,'380672a7-558b-4300-a86e-f490cdaa1409',26,1,NULL,'CHAIN','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(29,'4f4dc1e6-3d55-49f4-a79b-31b7cabd0e0c',27,NULL,26,'QUICK_LINK','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(30,'603e171b-c33c-453e-92ef-5794be6f9058',28,1,NULL,'FRONT_BRAKE','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(31,'11c70851-8fa2-4d89-8ed0-c5895595a12a',29,1,NULL,'REAR_BRAKE','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(32,'2bc567c0-51fb-4aeb-bcde-1c19a34d23a6',30,1,NULL,'FRONT_PADS','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(33,'baeb4fc2-4836-4c13-8d08-283dc024be57',31,1,NULL,'REAR_PADS','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(34,'63f0ea7d-bc77-4b63-8dd4-34d576b54b1e',32,NULL,3,'ROTOR','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(35,'919d5cb1-dd4e-4fe8-8e01-e1e88902f3fa',33,NULL,4,'ROTOR','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(36,'76f8dfb9-b7e4-45d0-8a6a-72849e02dfdb',34,1,NULL,'BATTERY','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,1,NULL);
INSERT INTO "installation" VALUES(37,'211e740c-f3e2-47e9-8182-532c02fec284',35,2,NULL,'SHIFTERS','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(38,'562886dd-0d7f-43bf-825c-634ffb0a02c6',36,2,NULL,'REAR_DERAILLEUR','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(39,'927aa954-696d-4e2a-95fb-a28925627a2d',37,NULL,36,'PULLEY_UPPER','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(40,'27c94082-7758-4b87-baa8-d2eae74a1a3d',38,NULL,36,'PULLEY_LOWER','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(41,'2ac83a2b-293f-4ead-84f3-a2257fdf156a',39,2,NULL,'CRANKSET','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(42,'5af8fe1e-2c42-4543-a07c-7c9bd476f473',40,NULL,39,'CHAINRING_OUTER','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(43,'565c5189-8bd4-4d0a-b554-0d20a4be829a',41,2,NULL,'BOTTOM_BRACKET','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(44,'da4b5fd4-eadf-4f4a-8c80-4a174a37d9d9',42,NULL,10,'CASSETTE','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(45,'1fd5704f-2378-4e18-8f29-0f3049955d8b',43,2,NULL,'CHAIN','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(46,'8a4f8b95-6dba-4fb2-9dd5-6622cacdaffb',44,NULL,43,'QUICK_LINK','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(47,'6e0a332b-a05a-4928-acf6-a07288da8c9c',45,2,NULL,'FRONT_BRAKE','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(48,'91a19e62-2d7f-4af4-8ef9-1f96487132f2',46,2,NULL,'REAR_BRAKE','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(49,'7ca4510b-8952-43d3-b4a5-b8dd739d142d',47,2,NULL,'FRONT_PADS','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(50,'572bbf1b-c3c6-45de-bb75-6d6e631b9670',48,2,NULL,'REAR_PADS','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(51,'02c061ab-09ff-48ee-aed0-7a00ffded3b8',49,NULL,9,'ROTOR','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(52,'db673e3d-1c09-4ef0-8db7-cb2dd4d5bbbf',50,NULL,10,'ROTOR','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(53,'d66744ac-6889-49d2-9f35-812026788f17',51,2,NULL,'SHIFT_CABLE_REAR','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(54,'a297c00e-d228-44a1-aeb4-860e325fc014',52,2,NULL,'SHIFT_HOUSING_REAR','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,2,NULL);
INSERT INTO "installation" VALUES(55,'8669c580-4094-45c0-867a-4a559fd855b3',53,NULL,4,'TUBE','2026-08-22T10:00:00Z','2026-08-22T10:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL);
CREATE TABLE journal_entry (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	bike_id INTEGER, 
	component_id INTEGER, 
	entry_on VARCHAR(10) NOT NULL, 
	kind VARCHAR(8) NOT NULL, 
	text TEXT NOT NULL, 
	resolved_on VARCHAR(10), 
	created_at VARCHAR(20) NOT NULL, 
	updated_at VARCHAR(20), 
	voided_at VARCHAR(20), 
	void_reason TEXT, ride_id INTEGER REFERENCES ride (id), incident_type VARCHAR(16), incident_group VARCHAR(36), affected TEXT, repair VARCHAR(12), repair_text TEXT, repaired_on VARCHAR(10), repair_session_id INTEGER REFERENCES work_session (id), 
	PRIMARY KEY (id), 
	CONSTRAINT ck_journal_kind CHECK (kind IN ('NOTE','ISSUE')), 
	CONSTRAINT ck_journal_target CHECK (bike_id IS NOT NULL OR component_id IS NOT NULL), 
	FOREIGN KEY(bike_id) REFERENCES bike (id), 
	FOREIGN KEY(component_id) REFERENCES component (id), 
	UNIQUE (uuid)
);
INSERT INTO "journal_entry" VALUES(1,'879b2db4-dcbf-4b3d-8f7f-4b3e55775b9e',1,8,'2026-08-22','ISSUE','Pinch flat on a pothole, swapped the tube at the roadside.','2026-08-22','2026-12-08T16:46:49Z',NULL,NULL,NULL,1,'FLAT','60dfe7be-dfec-4417-bfc0-0b48ee122674',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "journal_entry" VALUES(2,'b71d63fa-bd17-4358-8fa4-cfa723754c6d',2,NULL,'2026-09-27','ISSUE','Slid out on wet leaves in a corner; scraped bar tape and rear derailleur.',NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,18,'CRASH','061ac3f2-9d10-45aa-b5bd-0d8b86d12744',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "journal_entry" VALUES(3,'20fb3a25-8de3-440f-ace1-16119f487277',1,21,'2026-10-15','ISSUE','Creak under load from the bottom bracket area.',NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,25,'DEFECT','d5b65f24-dec7-4fb0-8a75-f76688a28145',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "journal_entry" VALUES(4,'bcc43e0a-b724-40c7-a246-93578c53e024',1,NULL,'2026-08-19','NOTE','Fitted 32 mm tires; clearance is fine.',NULL,'2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
CREATE TABLE maintenance_event (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	action_code VARCHAR(32) NOT NULL, 
	component_id INTEGER, 
	bike_id INTEGER, 
	performed_at VARCHAR(20) NOT NULL, 
	performed_on VARCHAR(10) NOT NULL, 
	sort_utc VARCHAR(20) NOT NULL, 
	symptom TEXT, 
	work_done TEXT, 
	outcome TEXT, 
	measurement_value FLOAT, 
	measurement_unit VARCHAR(16), 
	consumable_id INTEGER, 
	consumable_qty FLOAT, 
	cost_cents INTEGER, 
	notes TEXT, 
	batch_ref VARCHAR(36), 
	voided_at VARCHAR(20), 
	void_reason TEXT, 
	created_at VARCHAR(20) NOT NULL, work_session_id INTEGER, shop TEXT, 
	PRIMARY KEY (id), 
	FOREIGN KEY(bike_id) REFERENCES bike (id), 
	FOREIGN KEY(component_id) REFERENCES component (id), 
	FOREIGN KEY(consumable_id) REFERENCES consumable (id), 
	UNIQUE (uuid)
);
INSERT INTO "maintenance_event" VALUES(1,'0f203450-9e8a-4d54-a634-c17b6017f279','WAX_HOT',26,1,'2026-08-19','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,1,30.0,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL);
INSERT INTO "maintenance_event" VALUES(2,'9ab445c6-5c1b-40e2-b4c4-d8216fa1d5ca','LUBE',43,2,'2026-08-19','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'wet lube for winter',NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL);
INSERT INTO "maintenance_event" VALUES(3,'9cef1f4a-b738-4ded-8adc-2e401362f80c','BATTERY_CHARGE',34,1,'2026-08-19','2026-08-19','2026-08-18T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL);
INSERT INTO "maintenance_event" VALUES(4,'143b0edb-e3bb-4478-94e6-1ce5c3febbfa','WAX_LIQUID',26,1,'2026-09-05','2026-09-05','2026-09-05T21:59:59Z',NULL,NULL,NULL,NULL,NULL,2,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL);
INSERT INTO "maintenance_event" VALUES(5,'01612810-f32d-49ff-ab4d-c2356e568ea5','WAX_HOT',26,1,'2026-09-20','2026-09-20','2026-09-19T22:00:00Z',NULL,NULL,NULL,NULL,NULL,1,30.0,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL);
INSERT INTO "maintenance_event" VALUES(6,'21cba063-6ba7-42d4-9a27-e2b5d8e76bad','BATTERY_CHARGE',34,1,'2026-09-20','2026-09-20','2026-09-19T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL);
INSERT INTO "maintenance_event" VALUES(7,'4eb78e64-f460-4c8f-b1d2-b518d04d3a31','CHAIN_MEASURE_WEAR',26,1,'2026-09-20','2026-09-20','2026-09-19T22:00:00Z',NULL,NULL,'OK',0.1,'%',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL);
INSERT INTO "maintenance_event" VALUES(8,'f76e820e-498d-4488-b503-20617b0da715','PAD_MEASURE',48,2,'2026-09-30','2026-09-30','2026-09-29T22:00:00Z',NULL,NULL,'OK',1.4,'mm',NULL,NULL,NULL,'gritty winter roads',NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL);
INSERT INTO "maintenance_event" VALUES(9,'80eedb64-7306-43d0-92c6-5063b144868f','LUBE',43,2,'2026-09-30','2026-09-30','2026-09-29T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL);
INSERT INTO "maintenance_event" VALUES(10,'9b254f90-51d4-45c0-b1ea-e9f1dcd523ef','FREEHUB_SERVICE',4,1,'2026-08-06','2026-08-06','2026-08-05T22:00:00Z',NULL,NULL,NULL,NULL,NULL,NULL,NULL,4500,'done by the seller before the wheel was sold',NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL,NULL);
CREATE TABLE operation (
	id INTEGER NOT NULL, 
	client_op_id VARCHAR(64) NOT NULL, 
	kind VARCHAR(48) NOT NULL, 
	result_json TEXT NOT NULL, 
	created_at VARCHAR(20) NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (client_op_id)
);
CREATE TABLE pick_list_item (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	list_code VARCHAR(24) NOT NULL, 
	name TEXT NOT NULL, 
	hidden_at VARCHAR(20), 
	merged_into_id INTEGER, 
	created_at VARCHAR(20) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(merged_into_id) REFERENCES pick_list_item (id), 
	UNIQUE (uuid), 
	CONSTRAINT uq_pick_list_item UNIQUE (list_code, name)
);
INSERT INTO "pick_list_item" VALUES(1,'87443d5e-6b61-4c41-9627-303f8cfd90a1','SHOP','Sample shop',NULL,NULL,'2026-12-08T16:46:49Z');
CREATE TABLE product (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	component_type VARCHAR(32) NOT NULL, 
	maker TEXT, 
	model TEXT NOT NULL, 
	specs_json TEXT NOT NULL, 
	spec_source TEXT, 
	spec_version TEXT, 
	notes TEXT, 
	created_at VARCHAR(20) NOT NULL, list_price_cents INTEGER, 
	PRIMARY KEY (id), 
	UNIQUE (uuid)
);
INSERT INTO "product" VALUES(1,'cee5aa7d-d377-4ca8-b3e3-76ed59607cbf','SHIFTERS','Shimano','ST-R8170','{"function": "Dual control levers, 2\u00d712 Di2, hydraulic disc brake", "connection": "Wireless to the derailleurs", "power": "CR1632 coin cell in each lever", "brake fluid": "Shimano mineral oil"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(2,'20def58f-8ffd-4762-9cf9-9756f39cd17c','FRONT_DERAILLEUR','Shimano','FD-R8150','{"speeds": "2\u00d712", "mount": "Braze-on", "max chainring": "52T", "front capacity": "16T", "wire": "EW-SD300"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(3,'bce21b04-0203-4431-a1d2-a1b58719ce54','REAR_DERAILLEUR','Shimano','RD-R8150','{"speeds": "12", "max low sprocket": "34T", "total capacity": "39T", "charging": "Charging port for EW-EC300", "wire": "EW-SD300"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(4,'53af87ea-f595-4e4c-b794-05d311b0b50d','PULLEY_WHEEL','Shimano','RD-R8150 guide pulley','{"speeds": "12", "teeth": "13"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(5,'c97ec7da-c428-467d-8e2d-31dc6b7cc31e','PULLEY_WHEEL','Shimano','RD-R8150 tension pulley','{"speeds": "12", "teeth": "13"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(6,'71399f61-1ef3-4caf-a674-12729ad8aa7a','CRANKSET','Shimano','FC-R8100 172.5 mm','{"speeds": "2\u00d712", "crank length": "172.5 mm", "chainrings": "52-36T", "spindle": "Hollowtech II, 24 mm", "power meter": "none"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(7,'1a712855-1841-46e3-bf4f-92e3f94d0892','CHAINRING','Shimano','FC-R8100 chainring 52T','{"teeth": "52", "position": "outer", "for": "FC-R8100 52-36T"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(8,'aa207797-75e5-4918-81ea-6904e7130744','CHAINRING','Shimano','FC-R8100 chainring 36T','{"teeth": "36", "position": "inner", "for": "FC-R8100 52-36T"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(9,'93307121-4d42-4893-b5f5-43a03baf8d15','BOTTOM_BRACKET','Shimano','SM-BB-R60','{"standard": "BSA threaded, 68 mm shell", "spindle": "24 mm (Hollowtech II)"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(10,'a6487b56-0749-460b-94d1-b0dea11e95d4','CASSETTE','Shimano','CS-R8100-12 11-34','{"speeds": "12", "range": "11-34T", "sprockets": "11-12-13-14-15-17-19-21-24-27-30-34", "freehub": "Shimano HG 11-speed road (and 12-speed road) freehub"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(11,'10b694f7-7247-4bc2-9b38-86784129e07e','CHAIN','Shimano','CN-M8100','{"speeds": "12 (Hyperglide+)", "links": "116 (shorten to fit)", "joining": "Quick link SM-CN910-12"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(12,'64d6b357-bd23-43c1-89d8-eadb87de65dc','QUICK_LINK','Shimano','SM-CN910-12','{"speeds": "12", "reuse": "Shimano recommends a new link after opening"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(13,'2d39dd78-f213-467d-b009-1eea5661b327','BRAKE_CIRCUIT','Shimano','BR-R8170 front','{"caliper": "BR-R8170, flat mount, 2 pistons", "lever": "ST-R8170", "hose": "SM-BH90-JK-SSR", "fluid": "Shimano mineral oil", "rotor": "140 / 160 mm"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(14,'3944d1a5-339c-4d82-96d4-ecc8c683a453','BRAKE_CIRCUIT','Shimano','BR-R8170 rear','{"caliper": "BR-R8170, flat mount, 2 pistons", "lever": "ST-R8170", "hose": "SM-BH90-JK-SSR", "fluid": "Shimano mineral oil", "rotor": "140 / 160 mm"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(15,'bd912b44-a92d-48a6-9d5e-74cf72efece0','BRAKE_PADS','Shimano','L05A-RF','{"compound": "Resin", "cooling": "Fins", "fits": "BR-R8170 (also K05S-RX resin, no fins)"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(16,'7a2865a7-f87a-472b-aef5-68b8ee840e3d','BRAKE_ROTOR','Shimano','RT-CL800 160 mm','{"size": "160 mm", "mount": "Center Lock", "technology": "Ice Tech Freeza", "alternative": "RT-MT800 (same size) is also listed for this caliper"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(17,'51c4cab7-5e7c-4266-982b-ba9cd4540385','BRAKE_ROTOR','Shimano','RT-CL800 140 mm','{"size": "140 mm", "mount": "Center Lock", "technology": "Ice Tech Freeza", "alternative": "RT-MT800 (same size) is also listed for this caliper"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(18,'d84f4f7f-f9d8-4fbe-9c69-eef2641a3b13','BATTERY','Shimano','BT-DN300','{"type": "Internal (seatpost or frame)", "ports": "3 \u00d7 EW-SD300", "charging": "EW-EC300 cable at the rear derailleur port"}','Retailer listings of the R8100 Di2 groupset and its parts, 2026-10-25; not yet checked against productinfo.shimano.com','groupset template SHIMANO_ULTEGRA_DI2_R8100, 2026-10-25','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(19,'b973398c-2e15-4a72-b1b5-7164ea3cf847','SHIFTERS','Shimano','ST-RX820','{"function": "Shift/brake lever right (1\u00d712 mechanical) + brake lever left, hydraulic disc", "brake fluid": "Shimano mineral oil"}','Retailer listings and launch news of GRX RX820/RX825 (bike-components.de, bike24.com, eatsleepcycle.com, veloplus.ee, road.cc), 2026-10-26; not yet checked against productinfo.shimano.com','groupset template SHIMANO_GRX_RX820_1X12, 2026-10-26','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(20,'ea3dcb63-e15c-465b-abfc-e566750f947d','REAR_DERAILLEUR','Shimano','RD-RX822-SGS','{"speeds": "12", "max low sprocket": "51T", "clutch": "Shadow RD+"}','Retailer listings and launch news of GRX RX820/RX825 (bike-components.de, bike24.com, eatsleepcycle.com, veloplus.ee, road.cc), 2026-10-26; not yet checked against productinfo.shimano.com','groupset template SHIMANO_GRX_RX820_1X12, 2026-10-26','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(21,'9d5fa29c-e115-4450-bdd0-9f68c2daa86b','PULLEY_WHEEL','Shimano','RD-RX822 guide pulley','{"speeds": "12", "teeth": "13"}','Retailer listings and launch news of GRX RX820/RX825 (bike-components.de, bike24.com, eatsleepcycle.com, veloplus.ee, road.cc), 2026-10-26; not yet checked against productinfo.shimano.com','groupset template SHIMANO_GRX_RX820_1X12, 2026-10-26','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(22,'2c8b410e-60c9-490e-8375-3b174a1f6a1b','PULLEY_WHEEL','Shimano','RD-RX822 tension pulley','{"speeds": "12", "teeth": "13"}','Retailer listings and launch news of GRX RX820/RX825 (bike-components.de, bike24.com, eatsleepcycle.com, veloplus.ee, road.cc), 2026-10-26; not yet checked against productinfo.shimano.com','groupset template SHIMANO_GRX_RX820_1X12, 2026-10-26','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(23,'d3cdd04d-5cdc-4365-833c-4ca625e39109','CRANKSET','Shimano','FC-RX820-1 172.5 mm','{"speeds": "1\u00d712", "crank length": "172.5 mm", "chainring": "40T", "spindle": "Hollowtech II, 24 mm"}','Retailer listings and launch news of GRX RX820/RX825 (bike-components.de, bike24.com, eatsleepcycle.com, veloplus.ee, road.cc), 2026-10-26; not yet checked against productinfo.shimano.com','groupset template SHIMANO_GRX_RX820_1X12, 2026-10-26','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(24,'f517d14d-6226-4b5a-8ddb-49ea39f5c9ab','CHAINRING','Shimano','SM-CRX820-1 40T','{"teeth": "40", "position": "single (1\u00d7)"}','Retailer listings and launch news of GRX RX820/RX825 (bike-components.de, bike24.com, eatsleepcycle.com, veloplus.ee, road.cc), 2026-10-26; not yet checked against productinfo.shimano.com','groupset template SHIMANO_GRX_RX820_1X12, 2026-10-26','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(25,'591e5c7f-24fc-4762-b773-db75f0fe7ec0','CASSETTE','Shimano','CS-M8100-12 10-45','{"speeds": "12", "range": "10-45T", "sprockets": "10-12-14-16-18-21-24-28-32-36-40-45", "freehub": "Shimano Micro Spline"}','Retailer listings and launch news of GRX RX820/RX825 (bike-components.de, bike24.com, eatsleepcycle.com, veloplus.ee, road.cc), 2026-10-26; not yet checked against productinfo.shimano.com','groupset template SHIMANO_GRX_RX820_1X12, 2026-10-26','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(26,'2ece25d7-7ae2-4750-8cf4-f39f4e261cb5','BRAKE_CIRCUIT','Shimano','BR-RX820 front','{"caliper": "BR-RX820, flat mount, 2 pistons", "lever": "ST-RX820", "fluid": "Shimano mineral oil", "rotor": "140 / 160 mm"}','Retailer listings and launch news of GRX RX820/RX825 (bike-components.de, bike24.com, eatsleepcycle.com, veloplus.ee, road.cc), 2026-10-26; not yet checked against productinfo.shimano.com','groupset template SHIMANO_GRX_RX820_1X12, 2026-10-26','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(27,'e5f79f40-8bd9-427a-8939-07898d240e07','BRAKE_CIRCUIT','Shimano','BR-RX820 rear','{"caliper": "BR-RX820, flat mount, 2 pistons", "lever": "ST-RX820", "fluid": "Shimano mineral oil", "rotor": "140 / 160 mm"}','Retailer listings and launch news of GRX RX820/RX825 (bike-components.de, bike24.com, eatsleepcycle.com, veloplus.ee, road.cc), 2026-10-26; not yet checked against productinfo.shimano.com','groupset template SHIMANO_GRX_RX820_1X12, 2026-10-26','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(28,'eae642a8-3c13-4704-ac25-8266e8fd629f','BRAKE_ROTOR','Shimano','RT-MT800 160 mm','{"size": "160 mm", "mount": "Center Lock", "technology": "Ice Tech Freeza"}','Retailer listings and launch news of GRX RX820/RX825 (bike-components.de, bike24.com, eatsleepcycle.com, veloplus.ee, road.cc), 2026-10-26; not yet checked against productinfo.shimano.com','groupset template SHIMANO_GRX_RX820_1X12, 2026-10-26','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(29,'04f0c566-52fe-4e93-be5b-130151e70c8a','SHIFT_CABLE','Shimano','Shimano shift cable','{"position": "rear"}','Retailer listings and launch news of GRX RX820/RX825 (bike-components.de, bike24.com, eatsleepcycle.com, veloplus.ee, road.cc), 2026-10-26; not yet checked against productinfo.shimano.com','groupset template SHIMANO_GRX_RX820_1X12, 2026-10-26','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(30,'97673e57-6d67-40b7-87ef-ffdeab80ee53','SHIFT_HOUSING','Shimano','Shimano shift housing','{"position": "rear"}','Retailer listings and launch news of GRX RX820/RX825 (bike-components.de, bike24.com, eatsleepcycle.com, veloplus.ee, road.cc), 2026-10-26; not yet checked against productinfo.shimano.com','groupset template SHIMANO_GRX_RX820_1X12, 2026-10-26','Specs from the groupset template, not verified against the maker''s documentation','2026-12-08T16:46:49Z',NULL);
INSERT INTO "product" VALUES(31,'e405c8cf-4175-4ef0-8270-332dc77271bd','INNER_TUBE','Sample','Road tube 700×28-32','{}',NULL,NULL,NULL,'2026-12-08T16:46:49Z',NULL);
CREATE TABLE product_compatibility (
	id INTEGER NOT NULL, 
	product_id INTEGER NOT NULL, 
	bike_id INTEGER NOT NULL, 
	verified BOOLEAN NOT NULL, 
	note TEXT, 
	created_at VARCHAR(20) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(bike_id) REFERENCES bike (id), 
	FOREIGN KEY(product_id) REFERENCES product (id), 
	CONSTRAINT uq_product_bike UNIQUE (product_id, bike_id)
);
CREATE TABLE purchase_bundle (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	name TEXT NOT NULL, 
	merchant TEXT, 
	purchased_on VARCHAR(10), 
	price_cents INTEGER, 
	notes TEXT, 
	work_session_id INTEGER, 
	created_at VARCHAR(20) NOT NULL, 
	updated_at VARCHAR(20) NOT NULL, 
	voided_at VARCHAR(20), 
	void_reason TEXT, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_bundle_price CHECK (price_cents IS NULL OR price_cents >= 0), 
	FOREIGN KEY(work_session_id) REFERENCES work_session (id), 
	UNIQUE (uuid)
);
INSERT INTO "purchase_bundle" VALUES(1,'54051c41-8a4f-4c24-be94-5c863aca1895','Shimano Ultegra Di2 R8100 · 2×12 · hydraulic disc groupset','Sample shop','2026-08-11',165000,NULL,1,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL);
CREATE TABLE "reminder_snooze" (
	id INTEGER NOT NULL, 
	component_id INTEGER, 
	rule_code VARCHAR(48) NOT NULL, 
	until_date VARCHAR(10), 
	until_km FLOAT, 
	note TEXT, 
	created_at VARCHAR(20) NOT NULL, 
	cleared_at VARCHAR(20), 
	bike_id INTEGER, 
	PRIMARY KEY (id), 
	CONSTRAINT fk_reminder_snooze_bike FOREIGN KEY(bike_id) REFERENCES bike (id), 
	FOREIGN KEY(component_id) REFERENCES component (id)
);
CREATE TABLE ride (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	bike_id INTEGER, 
	name TEXT, 
	ride_date VARCHAR(10) NOT NULL, 
	start_time_utc VARCHAR(20), 
	sort_utc VARCHAR(20) NOT NULL, 
	distance_km FLOAT, 
	duration_s INTEGER, 
	sport_type VARCHAR(32) NOT NULL, 
	usage_profile_id INTEGER, 
	source_kind VARCHAR(16) NOT NULL, 
	status VARCHAR(16) NOT NULL, 
	inclusion VARCHAR(16) NOT NULL, 
	exclusion_reason TEXT, 
	assignment_uncertain BOOLEAN NOT NULL, 
	uncertainty_note TEXT, 
	notes TEXT, 
	created_at VARCHAR(20) NOT NULL, 
	updated_at VARCHAR(20) NOT NULL, conditions VARCHAR(8), 
	PRIMARY KEY (id), 
	CONSTRAINT ck_ride_inclusion CHECK (inclusion IN ('INCLUDED','EXCLUDED')), 
	CONSTRAINT ck_ride_source_kind CHECK (source_kind IN ('MANUAL','CSV','STRAVA')), 
	CONSTRAINT ck_ride_status CHECK (status IN ('ACTIVE','SOURCE_DELETED')), 
	CONSTRAINT ck_ride_distance CHECK (distance_km IS NULL OR distance_km >= 0), 
	FOREIGN KEY(bike_id) REFERENCES bike (id), 
	FOREIGN KEY(usage_profile_id) REFERENCES usage_profile (id), 
	UNIQUE (uuid)
);
INSERT INTO "ride" VALUES(1,'50578188-4547-4470-b6c5-57400d9d2105',1,'Coffee ride','2026-08-22',NULL,'2026-08-21T22:00:00Z',78.5,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(2,'c98d8541-728d-49ba-83b3-700c5c243563',1,'Vineyards','2026-08-25',NULL,'2026-08-24T22:00:00Z',83.7,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(3,'f7b1a418-b071-4686-b8ea-1a5087327062',1,'Coffee ride','2026-08-27',NULL,'2026-08-26T22:00:00Z',87.2,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(4,'d5f83ecc-13dd-414a-91b5-b7ec76698961',1,'Zwift workout','2026-08-29','2026-08-29T16:30:00Z','2026-08-29T16:30:00Z',38.4,3600,'VirtualRide',2,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL);
INSERT INTO "ride" VALUES(5,'ffe1e502-2740-42c2-84b1-2423c8f942d5',2,'Long Sunday','2026-08-30',NULL,'2026-08-29T22:00:00Z',55.7,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','WET');
INSERT INTO "ride" VALUES(6,'f2627851-2b90-47ae-abd1-6886b747fe53',1,'Coffee ride','2026-09-05',NULL,'2026-09-04T22:00:00Z',78.7,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(7,'c2eb95ba-7eb3-4a4b-b62e-98d298bf57e6',2,'Club ride','2026-09-06',NULL,'2026-09-05T22:00:00Z',66.9,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','WET');
INSERT INTO "ride" VALUES(8,'385e1953-2dd0-4489-8cbd-72e2b8981350',1,'After work','2026-09-10',NULL,'2026-09-09T22:00:00Z',37.1,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(9,'097c20a8-d130-425f-8434-bf49532faff2',1,'Vineyards','2026-09-12',NULL,'2026-09-11T22:00:00Z',84.8,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(10,'27041160-56cc-4ccf-a421-fe3446902e26',2,'Recovery spin','2026-09-13',NULL,'2026-09-12T22:00:00Z',80.1,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(11,'9cd20252-f915-4ac7-8f2c-ca41d233af56',1,'Recovery spin','2026-09-15',NULL,'2026-09-14T22:00:00Z',106.8,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(12,'5487796e-957f-4f13-b507-5823573ca21b',1,'Hill repeats','2026-09-17',NULL,'2026-09-16T22:00:00Z',37.2,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(13,'9752b648-10de-4bdd-a0a6-798cb01afe25',1,'Coffee ride','2026-09-19',NULL,'2026-09-18T22:00:00Z',79.5,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(14,'b62e8f29-20ab-469f-8f72-31a8f8eb3962',2,'Hill repeats','2026-09-20',NULL,'2026-09-19T22:00:00Z',47.1,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(15,'25882d36-f786-496f-842f-814958650273',1,'Gravel detour','2026-09-22',NULL,'2026-09-21T22:00:00Z',92.3,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(16,'3eca3ea0-fc66-4bb5-9314-39b1dc3a62b7',1,'Gravel detour','2026-09-24',NULL,'2026-09-23T22:00:00Z',81.6,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(17,'52ba6fdd-bff7-4572-b230-2b0ea87cda84',1,'Club ride','2026-09-26',NULL,'2026-09-25T22:00:00Z',52.2,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','WET');
INSERT INTO "ride" VALUES(18,'5705a98e-df9f-4629-a7ed-a15d9c399e9d',2,'Vineyards','2026-09-27',NULL,'2026-09-26T22:00:00Z',84.1,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(19,'c8160fe6-db6d-4340-a85c-e15a5566b7fa',1,'Zwift workout','2026-10-01','2026-10-01T16:30:00Z','2026-10-01T16:30:00Z',35.4,3600,'VirtualRide',2,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL);
INSERT INTO "ride" VALUES(20,'a0c13404-33c9-4c4d-92c7-84f1a3af7994',1,'Long Sunday','2026-10-03',NULL,'2026-10-02T22:00:00Z',77.3,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(21,'5554cdba-9ebd-4547-9554-8383e9df9887',1,'Coffee ride','2026-10-06',NULL,'2026-10-05T22:00:00Z',112.9,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(22,'32f32ad2-35ea-429f-a2c0-fab3550f818a',1,'River path','2026-10-08',NULL,'2026-10-07T22:00:00Z',57.0,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(23,'ad1282c2-58fc-4e19-8cf8-13fb61f8915b',1,'Club ride','2026-10-10',NULL,'2026-10-09T22:00:00Z',40.5,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(24,'dfa905eb-cc81-448d-a14f-a3dcd2865d28',2,'Long Sunday','2026-10-11',NULL,'2026-10-10T22:00:00Z',49.7,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','WET');
INSERT INTO "ride" VALUES(25,'42dde896-4830-4f8e-a2a1-8846c2823c51',1,'Coffee ride','2026-10-15',NULL,'2026-10-14T22:00:00Z',81.5,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','DRY');
INSERT INTO "ride" VALUES(26,'c4cc438f-cd2f-4058-9375-06e03950c47d',1,'Zwift workout','2026-10-17','2026-10-17T16:30:00Z','2026-10-17T16:30:00Z',25.7,3600,'VirtualRide',2,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL);
INSERT INTO "ride" VALUES(27,'4fa5caa4-bf46-4839-a9d2-bef452447445',2,'After work','2026-10-18',NULL,'2026-10-17T22:00:00Z',53.4,NULL,'Ride',NULL,'MANUAL','ACTIVE','INCLUDED',NULL,0,NULL,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','WET');
CREATE TABLE ride_equipment (
	ride_id INTEGER NOT NULL, 
	slot VARCHAR(32) NOT NULL, 
	component_id INTEGER, 
	note TEXT, 
	PRIMARY KEY (ride_id, slot), 
	FOREIGN KEY(component_id) REFERENCES component (id), 
	FOREIGN KEY(ride_id) REFERENCES ride (id)
);
CREATE TABLE ride_flag (
	id INTEGER NOT NULL, 
	ride_id INTEGER NOT NULL, 
	code VARCHAR(32) NOT NULL, 
	slot VARCHAR(32), 
	detail TEXT NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(ride_id) REFERENCES ride (id)
);
CREATE TABLE ride_override (
	ride_id INTEGER NOT NULL, 
	field VARCHAR(32) NOT NULL, 
	value_json TEXT NOT NULL, 
	set_at VARCHAR(20) NOT NULL, 
	PRIMARY KEY (ride_id, field), 
	FOREIGN KEY(ride_id) REFERENCES ride (id)
);
CREATE TABLE ride_source (
	id INTEGER NOT NULL, 
	ride_id INTEGER NOT NULL, 
	source_kind VARCHAR(16) NOT NULL, 
	source_account VARCHAR(64) NOT NULL, 
	source_ref VARCHAR(128) NOT NULL, 
	values_json TEXT NOT NULL, 
	payload_hash VARCHAR(64) NOT NULL, 
	import_batch_id INTEGER, 
	first_seen_at VARCHAR(20) NOT NULL, 
	last_seen_at VARCHAR(20) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(import_batch_id) REFERENCES import_batch (id), 
	FOREIGN KEY(ride_id) REFERENCES ride (id), 
	UNIQUE (ride_id), 
	CONSTRAINT uq_ride_source_identity UNIQUE (source_kind, source_account, source_ref)
);
CREATE TABLE service_order (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	component_id INTEGER NOT NULL, 
	bike_id INTEGER, 
	from_bike_id INTEGER, 
	from_parent_id INTEGER, 
	from_slot VARCHAR(40), 
	sent_at VARCHAR(20) NOT NULL, 
	sent_on VARCHAR(10) NOT NULL, 
	shop TEXT, 
	reason TEXT, 
	incident_group VARCHAR(36), 
	send_session_id INTEGER, 
	status VARCHAR(8) NOT NULL, 
	returned_at VARCHAR(20), 
	returned_on VARCHAR(10), 
	outcome VARCHAR(20), 
	cost_cents INTEGER, 
	receipt_ref TEXT, 
	return_notes TEXT, 
	return_session_id INTEGER, 
	event_id INTEGER, 
	replacement_id INTEGER, 
	created_at VARCHAR(20) NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_service_order_status CHECK (status IN ('OUT','BACK','VOIDED')), 
	CONSTRAINT ck_service_order_cost CHECK (cost_cents IS NULL OR cost_cents >= 0), 
	FOREIGN KEY(bike_id) REFERENCES bike (id), 
	FOREIGN KEY(component_id) REFERENCES component (id), 
	FOREIGN KEY(event_id) REFERENCES maintenance_event (id), 
	FOREIGN KEY(from_bike_id) REFERENCES bike (id), 
	FOREIGN KEY(from_parent_id) REFERENCES component (id), 
	FOREIGN KEY(replacement_id) REFERENCES component (id), 
	FOREIGN KEY(return_session_id) REFERENCES work_session (id), 
	FOREIGN KEY(send_session_id) REFERENCES work_session (id), 
	UNIQUE (uuid)
);
CREATE TABLE "service_rule" (
        id INTEGER NOT NULL, uuid VARCHAR(36) NOT NULL, rule_code VARCHAR(48) NOT NULL, name TEXT NOT NULL,
        component_type VARCHAR(32), component_id INTEGER, bike_id INTEGER, action_code VARCHAR(32) NOT NULL,
        "trigger" VARCHAR(20) NOT NULL, interval_km FLOAT, interval_months INTEGER,
        window_min_km FLOAT, window_max_km FLOAT, cycle_action_code VARCHAR(32), reset_actions_json TEXT NOT NULL,
        warn_km FLOAT, warn_days INTEGER, origin VARCHAR(16) NOT NULL, active BOOLEAN NOT NULL, notes TEXT,
        created_at VARCHAR(20) NOT NULL, updated_at VARCHAR(20) NOT NULL, requires_setup VARCHAR(12),
        interval_hours FLOAT, warn_hours FLOAT, interval_count INTEGER, after_top_up_km FLOAT,
        PRIMARY KEY (id),
        CONSTRAINT ck_rule_origin CHECK (origin IN ('DEFAULT','MANUFACTURER','PERSONAL')),
        CONSTRAINT ck_rule_window CHECK (trigger <> 'CYCLE_WINDOW' OR (window_min_km IS NOT NULL AND
            window_max_km >= window_min_km AND cycle_action_code IS NOT NULL)),
        CONSTRAINT ck_rule_interval CHECK (trigger <> 'INTERVAL' OR interval_km IS NOT NULL OR
            interval_months IS NOT NULL OR interval_hours IS NOT NULL),
        CONSTRAINT ck_rule_trigger CHECK (trigger IN ('INTERVAL','CYCLE_WINDOW','PARENT_COUNT','ONCE_AFTER_INSTALL','LIFETIME')),
        CONSTRAINT ck_rule_count CHECK (trigger <> 'PARENT_COUNT' OR interval_count >= 1),
        CONSTRAINT ck_rule_target CHECK ((component_type IS NOT NULL) + (component_id IS NOT NULL) + (bike_id IS NOT NULL) = 1),
        FOREIGN KEY(component_id) REFERENCES component (id),
        FOREIGN KEY(bike_id) REFERENCES bike (id),
        UNIQUE (uuid),
        CONSTRAINT ck_rule_lifetime CHECK (trigger <> 'LIFETIME' OR interval_km IS NOT NULL)
);
INSERT INTO "service_rule" VALUES(1,'79e17b03-93af-462b-8d01-a6dea20619ba','CHAIN_HOT_WAX','Hot wax chain','CHAIN',NULL,NULL,'WAX_HOT','INTERVAL',500.0,NULL,NULL,NULL,NULL,'["WAX_HOT"]',50.0,NULL,'DEFAULT',1,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,200.0);
INSERT INTO "service_rule" VALUES(2,'5948cf32-2cd5-455c-b070-f5ea01a503f8','CHAIN_LIQUID_WAX','Liquid-wax top-up','CHAIN',NULL,NULL,'WAX_LIQUID','CYCLE_WINDOW',NULL,NULL,250.0,300.0,'WAX_HOT','["WAX_LIQUID"]',25.0,NULL,'DEFAULT',1,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(3,'dd405820-6d6a-4a82-a428-96b4e81da6ac','CHAIN_WEAR_CHECK','Measure chain wear','CHAIN',NULL,NULL,'CHAIN_MEASURE_WEAR','INTERVAL',1000.0,NULL,NULL,NULL,NULL,'["CHAIN_MEASURE_WEAR"]',100.0,NULL,'DEFAULT',1,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(4,'56dd772a-e1ac-4dc6-a305-0ebe9411fde0','BRAKE_FLUID','Replace brake fluid','BRAKE_CIRCUIT',NULL,NULL,'BRAKE_FLUID_REPLACE','INTERVAL',NULL,24,NULL,NULL,NULL,'["BRAKE_FLUID_REPLACE"]',NULL,30,'DEFAULT',1,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(5,'3265ce79-28d7-481d-a45e-bc2deef6c28e','BRAKE_PAD_CHECK','Check brake pads','BRAKE_PADS',NULL,NULL,'PAD_MEASURE','INTERVAL',1000.0,NULL,NULL,NULL,NULL,'["PAD_MEASURE"]',100.0,NULL,'DEFAULT',1,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(6,'d70b858c-dd0c-4646-981f-817915e2267d','FRONT_WHEEL_INSPECTION','Inspect wheel','FRONT_WHEEL',NULL,NULL,'WHEEL_INSPECT','INTERVAL',3000.0,12,NULL,NULL,NULL,'["WHEEL_INSPECT"]',200.0,30,'DEFAULT',1,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(7,'83ebdd1e-2c95-41c5-8d01-1a1ef7e55eb0','REAR_WHEEL_INSPECTION','Inspect wheel','REAR_WHEEL',NULL,NULL,'WHEEL_INSPECT','INTERVAL',3000.0,12,NULL,NULL,NULL,'["WHEEL_INSPECT"]',200.0,30,'DEFAULT',1,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(8,'1aab1387-03f3-4b87-a998-e2476e670da3','FRONT_HUB_BEARINGS','Service hub bearings','FRONT_WHEEL',NULL,NULL,'HUB_BEARING_SERVICE','INTERVAL',10000.0,NULL,NULL,NULL,NULL,'["HUB_BEARING_SERVICE"]',500.0,NULL,'DEFAULT',1,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(9,'74386f40-1a00-4dd9-bf58-dcdde4e8ac7c','REAR_HUB_BEARINGS','Service hub bearings','REAR_WHEEL',NULL,NULL,'HUB_BEARING_SERVICE','INTERVAL',10000.0,NULL,NULL,NULL,NULL,'["HUB_BEARING_SERVICE"]',500.0,NULL,'DEFAULT',1,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(10,'2a9e3cfa-d6ad-4e5c-aa0c-635b23e759e0','FREEHUB','Service freehub','REAR_WHEEL',NULL,NULL,'FREEHUB_SERVICE','INTERVAL',5000.0,12,NULL,NULL,NULL,'["FREEHUB_SERVICE"]',300.0,30,'DEFAULT',1,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(11,'a4a67465-b962-4e2e-8429-aa4d3c572826','TIRE_CHECK','Inspect tire','TIRE',NULL,NULL,'TIRE_INSPECT','INTERVAL',1000.0,12,NULL,NULL,NULL,'["TIRE_INSPECT"]',100.0,30,'DEFAULT',1,'Yearly also for sidewall cracks from age; no bicycle-tire age limit was found.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(12,'c60cfa61-ab82-4cc3-be7d-fffce731565c','TIRE_REPLACE','Replace tire','TIRE',NULL,NULL,'TIRE_INSPECT','LIFETIME',6000.0,NULL,NULL,NULL,NULL,'[]',500.0,NULL,'DEFAULT',1,'Personal value (Dirk 2026-11-15: a tire lasts about 6,000 km). Counts the tire''s own total km on every wheel and bike, km from before included; logging work does not reset it, a new tire starts at 0. Replace sooner when the tread is worn, cut or the sidewalls crack.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(13,'c7665dd5-a671-4d2c-b6d5-030ad4dbd87b','TIRE_SEALANT','Top up sealant','TIRE',NULL,NULL,'SEALANT_TOP_UP','INTERVAL',NULL,3,NULL,NULL,NULL,'["SEALANT_TOP_UP", "SEALANT_RENEW"]',NULL,14,'MANUFACTURER',1,'Stan''s: sealant lasts 2–6 months; check every 3 months (stans.com sealant support).','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','TUBELESS',NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(14,'de24df63-29e0-49b7-85d0-3c6106739c60','TIRE_SEALANT_RENEW','Clean out and renew sealant','TIRE',NULL,NULL,'SEALANT_RENEW','INTERVAL',NULL,12,NULL,NULL,NULL,'["SEALANT_RENEW"]',NULL,30,'MANUFACTURER',1,'Stan''s: take the tire off and clean out old sealant once a year; check rim tape and valves at the same time (stans.com sealant support).','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','TUBELESS',NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(15,'b5b75d58-19a5-4a5b-8687-fbd4705d63f3','VALVE_CORE','Replace valve core','TUBELESS_VALVE',NULL,NULL,'VALVE_CORE_REPLACE','INTERVAL',NULL,12,NULL,NULL,NULL,'["VALVE_CORE_REPLACE"]',NULL,30,'DEFAULT',1,'At the yearly sealant clean-out; personal value.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','TUBELESS',NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(16,'02964ae0-21e9-471c-b2e4-a1990150b5c8','FRONT_THRU_AXLE','Check and grease thru-axle','FRONT_WHEEL',NULL,NULL,'THRU_AXLE_SERVICE','INTERVAL',NULL,6,NULL,NULL,NULL,'["THRU_AXLE_SERVICE"]',NULL,14,'DEFAULT',1,'Personal value.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(17,'5958cb9c-9bb0-40fd-b2b4-80f79f4f2024','REAR_THRU_AXLE','Check and grease thru-axle','REAR_WHEEL',NULL,NULL,'THRU_AXLE_SERVICE','INTERVAL',NULL,6,NULL,NULL,NULL,'["THRU_AXLE_SERVICE"]',NULL,14,'DEFAULT',1,'Personal value.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(18,'f204db67-90bc-478c-b521-ab1f4875234d','HEADSET_SERVICE','Service headset','HEADSET',NULL,NULL,'HEADSET_SERVICE','INTERVAL',5000.0,12,NULL,NULL,NULL,'["HEADSET_SERVICE"]',300.0,30,'DEFAULT',1,NULL,'2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(19,'b63109ff-dbf7-4b06-a803-6f7206a2f1ed','DI2_BATTERY_CHARGE','Charge Di2 battery','BATTERY',NULL,NULL,'BATTERY_CHARGE','INTERVAL',800.0,NULL,NULL,NULL,NULL,'["BATTERY_CHARGE"]',100.0,NULL,'DEFAULT',1,'Shimano BT-DN300: about 1000 km per charge (less with much front shifting); 800 km leaves a margin. Source: retailer listings (Rose, Tweeks), not verified with Shimano.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(20,'549d2667-5ec5-4252-8249-dcf1b017c0d0','POWER_METER_CHARGE','Charge power meter','POWER_METER',NULL,NULL,'POWER_CHARGE','INTERVAL',NULL,NULL,NULL,NULL,NULL,'["POWER_CHARGE"]',NULL,NULL,'DEFAULT',1,'Set to your power meter''s battery life with a margin.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,50.0,10.0,NULL,NULL);
INSERT INTO "service_rule" VALUES(21,'4fab48bf-cbeb-47cb-bdf9-8b0d2b45d304','POWER_PEDALS_CHARGE','Charge power-meter pedals','POWER_METER_PEDALS',NULL,NULL,'POWER_CHARGE','INTERVAL',NULL,NULL,NULL,NULL,NULL,'["POWER_CHARGE"]',NULL,NULL,'DEFAULT',1,'Favero Assioma PRO RS-1: at least 60 h per charge (up to about 160 h after a firmware update). 80 h is your choice (2026-10-26). Source: retailer listings quoting Favero, not verified.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,80.0,10.0,NULL,NULL);
INSERT INTO "service_rule" VALUES(22,'eed85d00-97ab-4273-8b66-aabfcb6c670b','SENSOR_BATTERY','Replace sensor battery','SENSOR',NULL,NULL,'COIN_CELL_REPLACE','INTERVAL',NULL,12,NULL,NULL,NULL,'["COIN_CELL_REPLACE"]',NULL,30,'DEFAULT',1,'Magene S3+ (CR2032): about 500 h of riding per battery (retailer listings, not verified with Magene); 400 h leaves a margin. 12 months covers standby drain (your estimate).','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,400.0,40.0,NULL,NULL);
INSERT INTO "service_rule" VALUES(23,'6ebf146e-ebed-4caf-a1ec-b68679e5a75b','SHIFTER_COIN_CELLS','Replace shifter coin cells','SHIFTERS',NULL,NULL,'COIN_CELL_REPLACE','INTERVAL',NULL,18,NULL,NULL,NULL,'["COIN_CELL_REPLACE"]',NULL,30,'DEFAULT',0,'Wireless Di2 levers (CR1632): about 1.5–2 years (retailer listings); 18 months leaves a margin. Off by default (wired and mechanical levers have no coin cell); switch it on for wireless levers. Keep CR1632 cells as counted stock to pick them when logging.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(24,'83c380fd-4afa-4f2f-92b2-39336c8bb2cd','COMPUTER_CHARGE','Charge bike computer','BIKE_COMPUTER',NULL,NULL,'BATTERY_CHARGE','INTERVAL',NULL,NULL,NULL,NULL,NULL,'["BATTERY_CHARGE"]',NULL,NULL,'DEFAULT',1,'Set to your device''s battery life with a margin (personal value).','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,20.0,4.0,NULL,NULL);
INSERT INTO "service_rule" VALUES(25,'6b5f848d-f970-4186-89d1-8ceb89d66ab7','LIGHT_CHARGE','Charge light','LIGHT',NULL,NULL,'BATTERY_CHARGE','INTERVAL',NULL,NULL,NULL,NULL,NULL,'["BATTERY_CHARGE"]',NULL,NULL,'DEFAULT',1,'Set to your light''s run time in the mode you use (personal value).','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,4.0,1.0,NULL,NULL);
INSERT INTO "service_rule" VALUES(26,'4280fc60-3336-4c63-8942-bbd577f56ab5','RADAR_CHARGE','Charge radar','RADAR',NULL,NULL,'BATTERY_CHARGE','INTERVAL',NULL,NULL,NULL,NULL,NULL,'["BATTERY_CHARGE"]',NULL,NULL,'DEFAULT',1,'Set to your radar''s run time in the mode you use (personal value).','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,6.0,2.0,NULL,NULL);
INSERT INTO "service_rule" VALUES(27,'e606e591-39cb-41b5-8e72-f15a719f6275','PULLEY_CHECK','Check pulley wheels','PULLEY_WHEEL',NULL,NULL,'PULLEY_INSPECT','INTERVAL',5000.0,NULL,NULL,NULL,NULL,'["PULLEY_INSPECT"]',300.0,NULL,'DEFAULT',1,'Common workshop practice, not a maker''s figure.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(28,'39706652-a8dd-4577-a95c-535131526407','CHAINRING_CHECK','Check chainring wear','CHAINRING',NULL,NULL,'CHAINRING_INSPECT','INTERVAL',5000.0,NULL,NULL,NULL,NULL,'["CHAINRING_INSPECT"]',300.0,NULL,'DEFAULT',1,'Check at least at every chain change; common practice, not a maker''s figure.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(29,'2a0509bc-a72d-4709-9e0c-3e18c5035ffb','QUICK_LINK_CHAINS','Replace quick link','QUICK_LINK',NULL,NULL,'QUICK_LINK_CHECK','PARENT_COUNT',NULL,NULL,NULL,NULL,NULL,'["QUICK_LINK_CHECK"]',NULL,NULL,'DEFAULT',1,'Wippermann Connex links are sold as reusable many times; no official limit was found. Replace after 2 chains (your choice) or as soon as it closes noticeably looser than new.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,2,NULL);
INSERT INTO "service_rule" VALUES(30,'4ab0a400-f743-419d-89ff-ce52c407ba2c','RIM_TAPE_CHECK','Check rim tape','RIM_TAPE',NULL,NULL,'RIM_TAPE_CHECK','INTERVAL',NULL,12,NULL,NULL,NULL,'["RIM_TAPE_CHECK"]',NULL,30,'DEFAULT',1,'Check at every tire change or yearly (tubes: tape covers the spoke holes; tubeless: it seals).','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(31,'696ba94e-776b-424f-95bf-f99d8eda338a','HOSE_CHECK','Inspect brake hoses and caliper','BRAKE_CIRCUIT',NULL,NULL,'HOSE_INSPECT','INTERVAL',NULL,12,NULL,NULL,NULL,'["HOSE_INSPECT", "BRAKE_FLUID_REPLACE"]',NULL,30,'DEFAULT',1,'With every fluid change or yearly; personal value.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(32,'b9f85c89-45fb-4774-80b8-f0c02693c96f','PAD_BED_IN','Bed in new pads','BRAKE_PADS',NULL,NULL,'BED_IN','ONCE_AFTER_INSTALL',NULL,NULL,NULL,100.0,NULL,'["BED_IN"]',NULL,NULL,'DEFAULT',1,'Once after fitting; after 100 km without it the pads count as bedded in.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(33,'d0108380-809b-4acf-8ca2-3a18594ae21f','ROTOR_BED_IN','Bed in new rotor','BRAKE_ROTOR',NULL,NULL,'BED_IN','ONCE_AFTER_INSTALL',NULL,NULL,NULL,100.0,NULL,'["BED_IN"]',NULL,NULL,'DEFAULT',1,'Once after fitting; after 100 km without it the rotor counts as bedded in.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(34,'eb5eb1b7-f6a0-47ea-a2b4-bb62974fd5e5','PEDAL_BEARINGS','Service pedal bearings','PEDALS',NULL,NULL,'PEDAL_SERVICE','INTERVAL',5000.0,12,NULL,NULL,NULL,'["PEDAL_SERVICE"]',300.0,30,'DEFAULT',1,'Rider figure, not a maker''s interval.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(35,'a19054fa-a67a-4320-9915-3f7e784e8235','POWER_PEDAL_BEARINGS','Service pedal bearings','POWER_METER_PEDALS',NULL,NULL,'PEDAL_SERVICE','INTERVAL',5000.0,12,NULL,NULL,NULL,'["PEDAL_SERVICE"]',300.0,30,'DEFAULT',1,'No Favero interval found; riders regrease Assioma pedals about yearly or every 2,500 km.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(36,'f0732def-8021-46ee-97dc-e655f1fa4d40','BB_CHECK','Check bottom bracket','BOTTOM_BRACKET',NULL,NULL,'BB_INSPECT','INTERVAL',6000.0,12,NULL,NULL,NULL,'["BB_INSPECT"]',300.0,30,'DEFAULT',1,'Personal value.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(37,'d362021a-c8f1-4896-84ef-a44ad6ff2702','BAR_TAPE_CHECK','Inspect bar tape','BAR_TAPE',NULL,NULL,'BAR_TAPE_INSPECT','INTERVAL',NULL,12,NULL,NULL,NULL,'["BAR_TAPE_INSPECT", "BAR_TAPE_REWRAP"]',NULL,30,'DEFAULT',1,'Personal value.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(38,'d093f714-30d9-4f9c-9d31-1e91009627e5','SEATPOST_PASTE','Re-paste seatpost','SEATPOST',NULL,NULL,'SEATPOST_SERVICE','INTERVAL',NULL,12,NULL,NULL,NULL,'["SEATPOST_SERVICE"]',NULL,30,'DEFAULT',1,'Stops a seatpost from seizing; personal value.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(39,'1b991c60-e37a-4349-902f-3b19ecd1212f','HANGER_CHECK','Check derailleur hanger','DERAILLEUR_HANGER',NULL,NULL,'HANGER_ALIGN','INTERVAL',NULL,12,NULL,NULL,NULL,'["HANGER_ALIGN"]',NULL,30,'DEFAULT',1,'Also after every crash; personal value.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(40,'67ebbd27-f9f6-4826-8db9-0e8ed0655d3a','CLEAT_CHECK','Inspect cleats','CLEATS',NULL,NULL,'CLEAT_INSPECT','INTERVAL',2000.0,NULL,NULL,NULL,NULL,'["CLEAT_INSPECT"]',200.0,NULL,'DEFAULT',1,'Replace when a wear pad is worn through or clipping feels different, often about 6,000 km (rider figure; BikeRadar).','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(41,'0c965d21-f45f-447d-9b6c-63ad4a8ab0a0','SHIFT_CABLE_CHECK','Check shift cable','SHIFT_CABLE',NULL,NULL,'CABLE_INSPECT','INTERVAL',5000.0,12,NULL,NULL,NULL,'["CABLE_INSPECT"]',300.0,30,'DEFAULT',1,'Personal value.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','MECHANICAL',NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(42,'8cb5c71a-9f52-45af-bb51-ca9ef9f3a5d2','SHIFT_HOUSING_CHECK','Check shift housing','SHIFT_HOUSING',NULL,NULL,'CABLE_INSPECT','INTERVAL',5000.0,12,NULL,NULL,NULL,'["CABLE_INSPECT"]',300.0,30,'DEFAULT',1,'Personal value.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','MECHANICAL',NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(43,'06718413-87da-4bd7-a12d-bfe794bb7629','BIKE_TORQUE_CHECK','Torque check','BIKE',NULL,NULL,'TORQUE_CHECK','INTERVAL',NULL,3,NULL,NULL,NULL,'["TORQUE_CHECK"]',NULL,14,'DEFAULT',1,'Every 3 months and once after the first ride on a newly fitted part (personal value). Torque values come from each product''s spec (torque_nm) where you entered it.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(44,'458104f2-1d24-4507-8ba2-5c809dc320a7','BIKE_DI2_CHECK','Di2 check (firmware, errors)','BIKE',NULL,NULL,'DI2_SYSTEM_CHECK','INTERVAL',NULL,6,NULL,NULL,NULL,'["DI2_SYSTEM_CHECK"]',NULL,14,'DEFAULT',1,'Firmware is updated with Shimano E-TUBE; 6 months is a personal value.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','ELECTRONIC',NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(45,'f742bcb0-a7ec-45b7-a3b4-69d46b58b326','BIKE_DI2_WIRES','Inspect Di2 wires','BIKE',NULL,NULL,'DI2_WIRE_INSPECT','INTERVAL',NULL,12,NULL,NULL,NULL,'["DI2_WIRE_INSPECT"]',NULL,30,'DEFAULT',1,'Personal value.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z','ELECTRONIC',NULL,NULL,NULL,NULL);
INSERT INTO "service_rule" VALUES(46,'1d831816-288e-4092-a331-cd8288a8d5bd','BIKE_FULL_SERVICE','Yearly full service','BIKE',NULL,NULL,'FULL_SERVICE','INTERVAL',NULL,12,NULL,NULL,NULL,'["FULL_SERVICE"]',NULL,30,'DEFAULT',1,'Once a year, a full service of the whole bike: Wheel hub bearings: play and roughness; Headset: clean, grease, check play; Bottom bracket: play and noise; Brakes: bleed (or check lever feel), hoses, pads, rotors; Di2 wires and junction / shift cables and housing; Frame and fork: cracks, dents, chips; Drivetrain: deep clean, chain, cassette and chainring wear; Pedals: bearing play; Torque check of all bolts. Personal value; each job keeps its own reminder.','2026-12-08T16:46:49Z','2026-12-08T16:46:49Z',NULL,NULL,NULL,NULL,NULL);
CREATE TABLE strava_connection (
	athlete_id VARCHAR(32) NOT NULL, 
	status VARCHAR(16) NOT NULL, 
	retention_mode VARCHAR(16) NOT NULL, 
	cursor_epoch INTEGER, 
	last_success_at VARCHAR(20), 
	last_error TEXT, 
	updated_at VARCHAR(20) NOT NULL, 
	PRIMARY KEY (athlete_id), 
	CONSTRAINT ck_strava_retention CHECK (retention_mode IN ('PERMANENT','PROVISIONAL')), 
	CONSTRAINT ck_strava_status CHECK (status IN ('NOT_CONNECTED','ACTIVE','PAUSED','DISCONNECTED'))
);
CREATE TABLE usage_adjustment (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	component_id INTEGER, 
	bike_id INTEGER, 
	kind VARCHAR(16) NOT NULL, 
	effective_at VARCHAR(20) NOT NULL, 
	effective_utc VARCHAR(20) NOT NULL, 
	km FLOAT NOT NULL, 
	is_estimate BOOLEAN NOT NULL, 
	note TEXT, 
	voided_at VARCHAR(20), 
	created_at VARCHAR(20) NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_adjustment_kind CHECK (kind IN ('STARTING','CORRECTION')), 
	CONSTRAINT ck_adjustment_target CHECK ((bike_id IS NULL) <> (component_id IS NULL)), 
	FOREIGN KEY(bike_id) REFERENCES bike (id), 
	FOREIGN KEY(component_id) REFERENCES component (id), 
	UNIQUE (uuid)
);
INSERT INTO "usage_adjustment" VALUES(1,'ba548a64-237e-4f54-bb91-fd755ad122c8',NULL,1,'STARTING','2026-08-19','2026-08-18T22:00:00Z',850.0,1,NULL,NULL,'2026-12-08T16:46:49Z');
INSERT INTO "usage_adjustment" VALUES(2,'7d930737-3dc8-4eec-b71e-0dee35800951',1,NULL,'STARTING','2026-08-19','2026-08-18T22:00:00Z',850.0,1,'from Aurora SL''s starting km',NULL,'2026-12-08T16:46:49Z');
INSERT INTO "usage_adjustment" VALUES(3,'01f36a09-3c35-45f2-b0e4-b552026feef8',NULL,2,'STARTING','2026-08-19','2026-08-18T22:00:00Z',4200.0,1,NULL,NULL,'2026-12-08T16:46:49Z');
INSERT INTO "usage_adjustment" VALUES(4,'7997d731-4b0c-445f-a0fc-b6f2e58274fd',2,NULL,'STARTING','2026-08-19','2026-08-18T22:00:00Z',4200.0,1,'from Winter Allroad''s starting km',NULL,'2026-12-08T16:46:49Z');
INSERT INTO "usage_adjustment" VALUES(5,'ccf83882-3cb2-4d8b-967f-d27e1cc78d44',4,NULL,'STARTING','2026-08-19','2026-08-18T22:00:00Z',1200.0,1,'bought used; seller''s estimate',NULL,'2026-12-08T16:46:49Z');
CREATE TABLE usage_contribution (
	ride_id INTEGER NOT NULL, 
	component_id INTEGER NOT NULL, 
	bike_id INTEGER NOT NULL, 
	slot VARCHAR(32) NOT NULL, 
	sort_utc VARCHAR(20) NOT NULL, 
	km FLOAT NOT NULL, 
	duration_s INTEGER, 
	basis VARCHAR(16) NOT NULL, 
	certain BOOLEAN NOT NULL, 
	state VARCHAR(16) NOT NULL, 
	note TEXT, 
	PRIMARY KEY (ride_id, component_id), 
	CONSTRAINT ck_contribution_basis CHECK (basis IN ('HISTORY','EXPLICIT')), 
	CONSTRAINT ck_contribution_state CHECK (state IN ('COUNTED','IN_BASELINE')), 
	FOREIGN KEY(bike_id) REFERENCES bike (id), 
	FOREIGN KEY(component_id) REFERENCES component (id), 
	FOREIGN KEY(ride_id) REFERENCES ride (id)
);
INSERT INTO "usage_contribution" VALUES(1,1,1,'FRAME','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,15,1,'WHEELSET','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,3,1,'FRONT_WHEEL','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,5,1,'TIRE','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,6,1,'TUBE','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,32,1,'ROTOR','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,4,1,'REAR_WHEEL','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,7,1,'TIRE','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,8,1,'TUBE','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,25,1,'CASSETTE','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,33,1,'ROTOR','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,16,1,'SHIFTERS','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,17,1,'FRONT_DERAILLEUR','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,18,1,'REAR_DERAILLEUR','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,19,1,'PULLEY_UPPER','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,20,1,'PULLEY_LOWER','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,21,1,'CRANKSET','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,22,1,'CHAINRING_OUTER','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,23,1,'CHAINRING_INNER','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,24,1,'BOTTOM_BRACKET','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,26,1,'CHAIN','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,27,1,'QUICK_LINK','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,28,1,'FRONT_BRAKE','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,29,1,'REAR_BRAKE','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,30,1,'FRONT_PADS','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,31,1,'REAR_PADS','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(1,34,1,'BATTERY','2026-08-21T22:00:00Z',78.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,1,1,'FRAME','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,15,1,'WHEELSET','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,3,1,'FRONT_WHEEL','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,5,1,'TIRE','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,6,1,'TUBE','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,32,1,'ROTOR','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,4,1,'REAR_WHEEL','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,7,1,'TIRE','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,25,1,'CASSETTE','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,33,1,'ROTOR','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,53,1,'TUBE','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,16,1,'SHIFTERS','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,17,1,'FRONT_DERAILLEUR','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,18,1,'REAR_DERAILLEUR','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,19,1,'PULLEY_UPPER','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,20,1,'PULLEY_LOWER','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,21,1,'CRANKSET','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,22,1,'CHAINRING_OUTER','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,23,1,'CHAINRING_INNER','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,24,1,'BOTTOM_BRACKET','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,26,1,'CHAIN','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,27,1,'QUICK_LINK','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,28,1,'FRONT_BRAKE','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,29,1,'REAR_BRAKE','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,30,1,'FRONT_PADS','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,31,1,'REAR_PADS','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(2,34,1,'BATTERY','2026-08-24T22:00:00Z',83.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,1,1,'FRAME','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,15,1,'WHEELSET','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,3,1,'FRONT_WHEEL','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,5,1,'TIRE','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,6,1,'TUBE','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,32,1,'ROTOR','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,4,1,'REAR_WHEEL','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,7,1,'TIRE','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,25,1,'CASSETTE','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,33,1,'ROTOR','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,53,1,'TUBE','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,16,1,'SHIFTERS','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,17,1,'FRONT_DERAILLEUR','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,18,1,'REAR_DERAILLEUR','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,19,1,'PULLEY_UPPER','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,20,1,'PULLEY_LOWER','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,21,1,'CRANKSET','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,22,1,'CHAINRING_OUTER','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,23,1,'CHAINRING_INNER','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,24,1,'BOTTOM_BRACKET','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,26,1,'CHAIN','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,27,1,'QUICK_LINK','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,28,1,'FRONT_BRAKE','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,29,1,'REAR_BRAKE','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,30,1,'FRONT_PADS','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,31,1,'REAR_PADS','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(3,34,1,'BATTERY','2026-08-26T22:00:00Z',87.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,1,1,'FRAME','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,16,1,'SHIFTERS','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,17,1,'FRONT_DERAILLEUR','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,18,1,'REAR_DERAILLEUR','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,19,1,'PULLEY_UPPER','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,20,1,'PULLEY_LOWER','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,21,1,'CRANKSET','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,22,1,'CHAINRING_OUTER','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,23,1,'CHAINRING_INNER','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,24,1,'BOTTOM_BRACKET','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,26,1,'CHAIN','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,27,1,'QUICK_LINK','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,28,1,'FRONT_BRAKE','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,29,1,'REAR_BRAKE','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(4,34,1,'BATTERY','2026-08-29T16:30:00Z',38.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,2,2,'FRAME','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,9,2,'FRONT_WHEEL','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,11,2,'TIRE','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,12,2,'TUBE','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,49,2,'ROTOR','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,10,2,'REAR_WHEEL','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,13,2,'TIRE','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,14,2,'TUBE','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,42,2,'CASSETTE','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,50,2,'ROTOR','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,35,2,'SHIFTERS','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,36,2,'REAR_DERAILLEUR','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,37,2,'PULLEY_UPPER','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,38,2,'PULLEY_LOWER','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,39,2,'CRANKSET','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,40,2,'CHAINRING_OUTER','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,41,2,'BOTTOM_BRACKET','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,43,2,'CHAIN','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,44,2,'QUICK_LINK','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,45,2,'FRONT_BRAKE','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,46,2,'REAR_BRAKE','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,47,2,'FRONT_PADS','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,48,2,'REAR_PADS','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,51,2,'SHIFT_CABLE_REAR','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(5,52,2,'SHIFT_HOUSING_REAR','2026-08-29T22:00:00Z',55.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,1,1,'FRAME','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,15,1,'WHEELSET','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,3,1,'FRONT_WHEEL','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,5,1,'TIRE','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,6,1,'TUBE','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,32,1,'ROTOR','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,4,1,'REAR_WHEEL','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,7,1,'TIRE','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,25,1,'CASSETTE','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,33,1,'ROTOR','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,53,1,'TUBE','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,16,1,'SHIFTERS','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,17,1,'FRONT_DERAILLEUR','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,18,1,'REAR_DERAILLEUR','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,19,1,'PULLEY_UPPER','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,20,1,'PULLEY_LOWER','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,21,1,'CRANKSET','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,22,1,'CHAINRING_OUTER','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,23,1,'CHAINRING_INNER','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,24,1,'BOTTOM_BRACKET','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,26,1,'CHAIN','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,27,1,'QUICK_LINK','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,28,1,'FRONT_BRAKE','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,29,1,'REAR_BRAKE','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,30,1,'FRONT_PADS','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,31,1,'REAR_PADS','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(6,34,1,'BATTERY','2026-09-04T22:00:00Z',78.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,2,2,'FRAME','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,9,2,'FRONT_WHEEL','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,11,2,'TIRE','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,12,2,'TUBE','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,49,2,'ROTOR','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,10,2,'REAR_WHEEL','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,13,2,'TIRE','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,14,2,'TUBE','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,42,2,'CASSETTE','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,50,2,'ROTOR','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,35,2,'SHIFTERS','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,36,2,'REAR_DERAILLEUR','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,37,2,'PULLEY_UPPER','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,38,2,'PULLEY_LOWER','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,39,2,'CRANKSET','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,40,2,'CHAINRING_OUTER','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,41,2,'BOTTOM_BRACKET','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,43,2,'CHAIN','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,44,2,'QUICK_LINK','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,45,2,'FRONT_BRAKE','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,46,2,'REAR_BRAKE','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,47,2,'FRONT_PADS','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,48,2,'REAR_PADS','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,51,2,'SHIFT_CABLE_REAR','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(7,52,2,'SHIFT_HOUSING_REAR','2026-09-05T22:00:00Z',66.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,1,1,'FRAME','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,15,1,'WHEELSET','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,3,1,'FRONT_WHEEL','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,5,1,'TIRE','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,6,1,'TUBE','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,32,1,'ROTOR','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,4,1,'REAR_WHEEL','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,7,1,'TIRE','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,25,1,'CASSETTE','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,33,1,'ROTOR','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,53,1,'TUBE','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,16,1,'SHIFTERS','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,17,1,'FRONT_DERAILLEUR','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,18,1,'REAR_DERAILLEUR','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,19,1,'PULLEY_UPPER','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,20,1,'PULLEY_LOWER','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,21,1,'CRANKSET','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,22,1,'CHAINRING_OUTER','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,23,1,'CHAINRING_INNER','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,24,1,'BOTTOM_BRACKET','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,26,1,'CHAIN','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,27,1,'QUICK_LINK','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,28,1,'FRONT_BRAKE','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,29,1,'REAR_BRAKE','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,30,1,'FRONT_PADS','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,31,1,'REAR_PADS','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(8,34,1,'BATTERY','2026-09-09T22:00:00Z',37.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,1,1,'FRAME','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,15,1,'WHEELSET','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,3,1,'FRONT_WHEEL','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,5,1,'TIRE','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,6,1,'TUBE','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,32,1,'ROTOR','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,4,1,'REAR_WHEEL','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,7,1,'TIRE','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,25,1,'CASSETTE','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,33,1,'ROTOR','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,53,1,'TUBE','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,16,1,'SHIFTERS','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,17,1,'FRONT_DERAILLEUR','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,18,1,'REAR_DERAILLEUR','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,19,1,'PULLEY_UPPER','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,20,1,'PULLEY_LOWER','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,21,1,'CRANKSET','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,22,1,'CHAINRING_OUTER','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,23,1,'CHAINRING_INNER','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,24,1,'BOTTOM_BRACKET','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,26,1,'CHAIN','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,27,1,'QUICK_LINK','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,28,1,'FRONT_BRAKE','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,29,1,'REAR_BRAKE','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,30,1,'FRONT_PADS','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,31,1,'REAR_PADS','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(9,34,1,'BATTERY','2026-09-11T22:00:00Z',84.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,2,2,'FRAME','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,9,2,'FRONT_WHEEL','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,11,2,'TIRE','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,12,2,'TUBE','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,49,2,'ROTOR','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,10,2,'REAR_WHEEL','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,13,2,'TIRE','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,14,2,'TUBE','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,42,2,'CASSETTE','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,50,2,'ROTOR','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,35,2,'SHIFTERS','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,36,2,'REAR_DERAILLEUR','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,37,2,'PULLEY_UPPER','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,38,2,'PULLEY_LOWER','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,39,2,'CRANKSET','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,40,2,'CHAINRING_OUTER','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,41,2,'BOTTOM_BRACKET','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,43,2,'CHAIN','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,44,2,'QUICK_LINK','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,45,2,'FRONT_BRAKE','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,46,2,'REAR_BRAKE','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,47,2,'FRONT_PADS','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,48,2,'REAR_PADS','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,51,2,'SHIFT_CABLE_REAR','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(10,52,2,'SHIFT_HOUSING_REAR','2026-09-12T22:00:00Z',80.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,1,1,'FRAME','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,15,1,'WHEELSET','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,3,1,'FRONT_WHEEL','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,5,1,'TIRE','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,6,1,'TUBE','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,32,1,'ROTOR','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,4,1,'REAR_WHEEL','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,7,1,'TIRE','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,25,1,'CASSETTE','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,33,1,'ROTOR','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,53,1,'TUBE','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,16,1,'SHIFTERS','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,17,1,'FRONT_DERAILLEUR','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,18,1,'REAR_DERAILLEUR','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,19,1,'PULLEY_UPPER','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,20,1,'PULLEY_LOWER','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,21,1,'CRANKSET','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,22,1,'CHAINRING_OUTER','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,23,1,'CHAINRING_INNER','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,24,1,'BOTTOM_BRACKET','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,26,1,'CHAIN','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,27,1,'QUICK_LINK','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,28,1,'FRONT_BRAKE','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,29,1,'REAR_BRAKE','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,30,1,'FRONT_PADS','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,31,1,'REAR_PADS','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(11,34,1,'BATTERY','2026-09-14T22:00:00Z',106.8,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,1,1,'FRAME','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,15,1,'WHEELSET','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,3,1,'FRONT_WHEEL','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,5,1,'TIRE','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,6,1,'TUBE','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,32,1,'ROTOR','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,4,1,'REAR_WHEEL','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,7,1,'TIRE','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,25,1,'CASSETTE','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,33,1,'ROTOR','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,53,1,'TUBE','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,16,1,'SHIFTERS','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,17,1,'FRONT_DERAILLEUR','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,18,1,'REAR_DERAILLEUR','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,19,1,'PULLEY_UPPER','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,20,1,'PULLEY_LOWER','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,21,1,'CRANKSET','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,22,1,'CHAINRING_OUTER','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,23,1,'CHAINRING_INNER','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,24,1,'BOTTOM_BRACKET','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,26,1,'CHAIN','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,27,1,'QUICK_LINK','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,28,1,'FRONT_BRAKE','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,29,1,'REAR_BRAKE','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,30,1,'FRONT_PADS','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,31,1,'REAR_PADS','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(12,34,1,'BATTERY','2026-09-16T22:00:00Z',37.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,1,1,'FRAME','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,15,1,'WHEELSET','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,3,1,'FRONT_WHEEL','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,5,1,'TIRE','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,6,1,'TUBE','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,32,1,'ROTOR','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,4,1,'REAR_WHEEL','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,7,1,'TIRE','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,25,1,'CASSETTE','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,33,1,'ROTOR','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,53,1,'TUBE','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,16,1,'SHIFTERS','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,17,1,'FRONT_DERAILLEUR','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,18,1,'REAR_DERAILLEUR','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,19,1,'PULLEY_UPPER','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,20,1,'PULLEY_LOWER','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,21,1,'CRANKSET','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,22,1,'CHAINRING_OUTER','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,23,1,'CHAINRING_INNER','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,24,1,'BOTTOM_BRACKET','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,26,1,'CHAIN','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,27,1,'QUICK_LINK','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,28,1,'FRONT_BRAKE','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,29,1,'REAR_BRAKE','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,30,1,'FRONT_PADS','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,31,1,'REAR_PADS','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(13,34,1,'BATTERY','2026-09-18T22:00:00Z',79.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,2,2,'FRAME','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,9,2,'FRONT_WHEEL','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,11,2,'TIRE','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,12,2,'TUBE','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,49,2,'ROTOR','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,10,2,'REAR_WHEEL','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,13,2,'TIRE','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,14,2,'TUBE','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,42,2,'CASSETTE','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,50,2,'ROTOR','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,35,2,'SHIFTERS','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,36,2,'REAR_DERAILLEUR','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,37,2,'PULLEY_UPPER','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,38,2,'PULLEY_LOWER','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,39,2,'CRANKSET','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,40,2,'CHAINRING_OUTER','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,41,2,'BOTTOM_BRACKET','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,43,2,'CHAIN','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,44,2,'QUICK_LINK','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,45,2,'FRONT_BRAKE','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,46,2,'REAR_BRAKE','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,47,2,'FRONT_PADS','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,48,2,'REAR_PADS','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,51,2,'SHIFT_CABLE_REAR','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(14,52,2,'SHIFT_HOUSING_REAR','2026-09-19T22:00:00Z',47.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,1,1,'FRAME','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,15,1,'WHEELSET','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,3,1,'FRONT_WHEEL','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,5,1,'TIRE','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,6,1,'TUBE','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,32,1,'ROTOR','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,4,1,'REAR_WHEEL','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,7,1,'TIRE','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,25,1,'CASSETTE','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,33,1,'ROTOR','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,53,1,'TUBE','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,16,1,'SHIFTERS','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,17,1,'FRONT_DERAILLEUR','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,18,1,'REAR_DERAILLEUR','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,19,1,'PULLEY_UPPER','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,20,1,'PULLEY_LOWER','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,21,1,'CRANKSET','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,22,1,'CHAINRING_OUTER','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,23,1,'CHAINRING_INNER','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,24,1,'BOTTOM_BRACKET','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,26,1,'CHAIN','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,27,1,'QUICK_LINK','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,28,1,'FRONT_BRAKE','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,29,1,'REAR_BRAKE','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,30,1,'FRONT_PADS','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,31,1,'REAR_PADS','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(15,34,1,'BATTERY','2026-09-21T22:00:00Z',92.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,1,1,'FRAME','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,15,1,'WHEELSET','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,3,1,'FRONT_WHEEL','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,5,1,'TIRE','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,6,1,'TUBE','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,32,1,'ROTOR','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,4,1,'REAR_WHEEL','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,7,1,'TIRE','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,25,1,'CASSETTE','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,33,1,'ROTOR','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,53,1,'TUBE','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,16,1,'SHIFTERS','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,17,1,'FRONT_DERAILLEUR','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,18,1,'REAR_DERAILLEUR','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,19,1,'PULLEY_UPPER','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,20,1,'PULLEY_LOWER','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,21,1,'CRANKSET','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,22,1,'CHAINRING_OUTER','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,23,1,'CHAINRING_INNER','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,24,1,'BOTTOM_BRACKET','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,26,1,'CHAIN','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,27,1,'QUICK_LINK','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,28,1,'FRONT_BRAKE','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,29,1,'REAR_BRAKE','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,30,1,'FRONT_PADS','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,31,1,'REAR_PADS','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(16,34,1,'BATTERY','2026-09-23T22:00:00Z',81.6,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,1,1,'FRAME','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,15,1,'WHEELSET','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,3,1,'FRONT_WHEEL','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,5,1,'TIRE','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,6,1,'TUBE','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,32,1,'ROTOR','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,4,1,'REAR_WHEEL','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,7,1,'TIRE','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,25,1,'CASSETTE','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,33,1,'ROTOR','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,53,1,'TUBE','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,16,1,'SHIFTERS','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,17,1,'FRONT_DERAILLEUR','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,18,1,'REAR_DERAILLEUR','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,19,1,'PULLEY_UPPER','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,20,1,'PULLEY_LOWER','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,21,1,'CRANKSET','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,22,1,'CHAINRING_OUTER','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,23,1,'CHAINRING_INNER','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,24,1,'BOTTOM_BRACKET','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,26,1,'CHAIN','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,27,1,'QUICK_LINK','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,28,1,'FRONT_BRAKE','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,29,1,'REAR_BRAKE','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,30,1,'FRONT_PADS','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,31,1,'REAR_PADS','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(17,34,1,'BATTERY','2026-09-25T22:00:00Z',52.2,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,2,2,'FRAME','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,9,2,'FRONT_WHEEL','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,11,2,'TIRE','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,12,2,'TUBE','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,49,2,'ROTOR','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,10,2,'REAR_WHEEL','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,13,2,'TIRE','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,14,2,'TUBE','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,42,2,'CASSETTE','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,50,2,'ROTOR','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,35,2,'SHIFTERS','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,36,2,'REAR_DERAILLEUR','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,37,2,'PULLEY_UPPER','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,38,2,'PULLEY_LOWER','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,39,2,'CRANKSET','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,40,2,'CHAINRING_OUTER','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,41,2,'BOTTOM_BRACKET','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,43,2,'CHAIN','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,44,2,'QUICK_LINK','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,45,2,'FRONT_BRAKE','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,46,2,'REAR_BRAKE','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,47,2,'FRONT_PADS','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,48,2,'REAR_PADS','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,51,2,'SHIFT_CABLE_REAR','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(18,52,2,'SHIFT_HOUSING_REAR','2026-09-26T22:00:00Z',84.1,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,1,1,'FRAME','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,16,1,'SHIFTERS','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,17,1,'FRONT_DERAILLEUR','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,18,1,'REAR_DERAILLEUR','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,19,1,'PULLEY_UPPER','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,20,1,'PULLEY_LOWER','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,21,1,'CRANKSET','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,22,1,'CHAINRING_OUTER','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,23,1,'CHAINRING_INNER','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,24,1,'BOTTOM_BRACKET','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,26,1,'CHAIN','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,27,1,'QUICK_LINK','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,28,1,'FRONT_BRAKE','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,29,1,'REAR_BRAKE','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(19,34,1,'BATTERY','2026-10-01T16:30:00Z',35.4,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,1,1,'FRAME','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,15,1,'WHEELSET','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,3,1,'FRONT_WHEEL','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,5,1,'TIRE','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,6,1,'TUBE','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,32,1,'ROTOR','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,4,1,'REAR_WHEEL','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,7,1,'TIRE','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,25,1,'CASSETTE','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,33,1,'ROTOR','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,53,1,'TUBE','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,16,1,'SHIFTERS','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,17,1,'FRONT_DERAILLEUR','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,18,1,'REAR_DERAILLEUR','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,19,1,'PULLEY_UPPER','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,20,1,'PULLEY_LOWER','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,21,1,'CRANKSET','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,22,1,'CHAINRING_OUTER','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,23,1,'CHAINRING_INNER','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,24,1,'BOTTOM_BRACKET','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,26,1,'CHAIN','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,27,1,'QUICK_LINK','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,28,1,'FRONT_BRAKE','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,29,1,'REAR_BRAKE','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,30,1,'FRONT_PADS','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,31,1,'REAR_PADS','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(20,34,1,'BATTERY','2026-10-02T22:00:00Z',77.3,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,1,1,'FRAME','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,15,1,'WHEELSET','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,3,1,'FRONT_WHEEL','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,5,1,'TIRE','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,6,1,'TUBE','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,32,1,'ROTOR','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,4,1,'REAR_WHEEL','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,7,1,'TIRE','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,25,1,'CASSETTE','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,33,1,'ROTOR','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,53,1,'TUBE','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,16,1,'SHIFTERS','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,17,1,'FRONT_DERAILLEUR','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,18,1,'REAR_DERAILLEUR','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,19,1,'PULLEY_UPPER','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,20,1,'PULLEY_LOWER','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,21,1,'CRANKSET','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,22,1,'CHAINRING_OUTER','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,23,1,'CHAINRING_INNER','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,24,1,'BOTTOM_BRACKET','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,26,1,'CHAIN','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,27,1,'QUICK_LINK','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,28,1,'FRONT_BRAKE','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,29,1,'REAR_BRAKE','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,30,1,'FRONT_PADS','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,31,1,'REAR_PADS','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(21,34,1,'BATTERY','2026-10-05T22:00:00Z',112.9,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,1,1,'FRAME','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,15,1,'WHEELSET','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,3,1,'FRONT_WHEEL','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,5,1,'TIRE','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,6,1,'TUBE','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,32,1,'ROTOR','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,4,1,'REAR_WHEEL','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,7,1,'TIRE','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,25,1,'CASSETTE','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,33,1,'ROTOR','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,53,1,'TUBE','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,16,1,'SHIFTERS','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,17,1,'FRONT_DERAILLEUR','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,18,1,'REAR_DERAILLEUR','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,19,1,'PULLEY_UPPER','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,20,1,'PULLEY_LOWER','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,21,1,'CRANKSET','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,22,1,'CHAINRING_OUTER','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,23,1,'CHAINRING_INNER','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,24,1,'BOTTOM_BRACKET','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,26,1,'CHAIN','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,27,1,'QUICK_LINK','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,28,1,'FRONT_BRAKE','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,29,1,'REAR_BRAKE','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,30,1,'FRONT_PADS','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,31,1,'REAR_PADS','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(22,34,1,'BATTERY','2026-10-07T22:00:00Z',57.0,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,1,1,'FRAME','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,15,1,'WHEELSET','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,3,1,'FRONT_WHEEL','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,5,1,'TIRE','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,6,1,'TUBE','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,32,1,'ROTOR','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,4,1,'REAR_WHEEL','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,7,1,'TIRE','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,25,1,'CASSETTE','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,33,1,'ROTOR','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,53,1,'TUBE','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,16,1,'SHIFTERS','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,17,1,'FRONT_DERAILLEUR','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,18,1,'REAR_DERAILLEUR','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,19,1,'PULLEY_UPPER','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,20,1,'PULLEY_LOWER','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,21,1,'CRANKSET','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,22,1,'CHAINRING_OUTER','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,23,1,'CHAINRING_INNER','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,24,1,'BOTTOM_BRACKET','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,26,1,'CHAIN','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,27,1,'QUICK_LINK','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,28,1,'FRONT_BRAKE','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,29,1,'REAR_BRAKE','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,30,1,'FRONT_PADS','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,31,1,'REAR_PADS','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(23,34,1,'BATTERY','2026-10-09T22:00:00Z',40.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,2,2,'FRAME','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,9,2,'FRONT_WHEEL','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,11,2,'TIRE','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,12,2,'TUBE','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,49,2,'ROTOR','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,10,2,'REAR_WHEEL','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,13,2,'TIRE','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,14,2,'TUBE','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,42,2,'CASSETTE','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,50,2,'ROTOR','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,35,2,'SHIFTERS','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,36,2,'REAR_DERAILLEUR','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,37,2,'PULLEY_UPPER','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,38,2,'PULLEY_LOWER','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,39,2,'CRANKSET','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,40,2,'CHAINRING_OUTER','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,41,2,'BOTTOM_BRACKET','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,43,2,'CHAIN','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,44,2,'QUICK_LINK','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,45,2,'FRONT_BRAKE','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,46,2,'REAR_BRAKE','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,47,2,'FRONT_PADS','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,48,2,'REAR_PADS','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,51,2,'SHIFT_CABLE_REAR','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(24,52,2,'SHIFT_HOUSING_REAR','2026-10-10T22:00:00Z',49.7,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,1,1,'FRAME','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,15,1,'WHEELSET','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,3,1,'FRONT_WHEEL','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,5,1,'TIRE','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,6,1,'TUBE','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,32,1,'ROTOR','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,4,1,'REAR_WHEEL','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,7,1,'TIRE','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,25,1,'CASSETTE','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,33,1,'ROTOR','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,53,1,'TUBE','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,16,1,'SHIFTERS','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,17,1,'FRONT_DERAILLEUR','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,18,1,'REAR_DERAILLEUR','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,19,1,'PULLEY_UPPER','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,20,1,'PULLEY_LOWER','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,21,1,'CRANKSET','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,22,1,'CHAINRING_OUTER','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,23,1,'CHAINRING_INNER','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,24,1,'BOTTOM_BRACKET','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,26,1,'CHAIN','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,27,1,'QUICK_LINK','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,28,1,'FRONT_BRAKE','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,29,1,'REAR_BRAKE','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,30,1,'FRONT_PADS','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,31,1,'REAR_PADS','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(25,34,1,'BATTERY','2026-10-14T22:00:00Z',81.5,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,1,1,'FRAME','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,16,1,'SHIFTERS','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,17,1,'FRONT_DERAILLEUR','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,18,1,'REAR_DERAILLEUR','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,19,1,'PULLEY_UPPER','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,20,1,'PULLEY_LOWER','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,21,1,'CRANKSET','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,22,1,'CHAINRING_OUTER','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,23,1,'CHAINRING_INNER','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,24,1,'BOTTOM_BRACKET','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,26,1,'CHAIN','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,27,1,'QUICK_LINK','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,28,1,'FRONT_BRAKE','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,29,1,'REAR_BRAKE','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(26,34,1,'BATTERY','2026-10-17T16:30:00Z',25.7,3600,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,2,2,'FRAME','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,9,2,'FRONT_WHEEL','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,11,2,'TIRE','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,12,2,'TUBE','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,49,2,'ROTOR','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,10,2,'REAR_WHEEL','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,13,2,'TIRE','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,14,2,'TUBE','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,42,2,'CASSETTE','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,50,2,'ROTOR','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,35,2,'SHIFTERS','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,36,2,'REAR_DERAILLEUR','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,37,2,'PULLEY_UPPER','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,38,2,'PULLEY_LOWER','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,39,2,'CRANKSET','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,40,2,'CHAINRING_OUTER','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,41,2,'BOTTOM_BRACKET','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,43,2,'CHAIN','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,44,2,'QUICK_LINK','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,45,2,'FRONT_BRAKE','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,46,2,'REAR_BRAKE','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,47,2,'FRONT_PADS','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,48,2,'REAR_PADS','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,51,2,'SHIFT_CABLE_REAR','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
INSERT INTO "usage_contribution" VALUES(27,52,2,'SHIFT_HOUSING_REAR','2026-10-17T22:00:00Z',53.4,NULL,'HISTORY',1,'COUNTED',NULL);
CREATE TABLE usage_profile (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	code VARCHAR(48) NOT NULL, 
	name TEXT NOT NULL, 
	kind VARCHAR(16) NOT NULL, 
	excluded_slots_json TEXT NOT NULL, 
	excluded_types_json TEXT NOT NULL, 
	notes TEXT, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_profile_kind CHECK (kind IN ('OUTDOOR','TRAINER')), 
	UNIQUE (code), 
	UNIQUE (uuid)
);
INSERT INTO "usage_profile" VALUES(1,'794415d6-ae6e-494c-8c2e-bc1eda3b82f1','OUTDOOR','Outdoor','OUTDOOR','[]','[]','');
INSERT INTO "usage_profile" VALUES(2,'5dcd1f71-7ac0-4af3-985b-0d24b260c003','DIRECT_DRIVE_TRAINER','Direct-drive trainer (wheels off)','TRAINER','["WHEELSET", "FRONT_WHEEL", "REAR_WHEEL", "CASSETTE"]','["BRAKE_PADS", "TIRE", "BRAKE_ROTOR"]','Rear wheel and cassette are removed; the trainer has its own cassette. Front wheel, tires, rotors and pads do not wear.');
CREATE TABLE work_session (
	id INTEGER NOT NULL, 
	uuid VARCHAR(36) NOT NULL, 
	performed_at VARCHAR(20) NOT NULL, 
	performed_on VARCHAR(10) NOT NULL, 
	bike_id INTEGER, 
	title TEXT, 
	notes TEXT, 
	created_at VARCHAR(20) NOT NULL, 
	undone_at VARCHAR(20), 
	undo_reason TEXT, 
	PRIMARY KEY (id), 
	FOREIGN KEY(bike_id) REFERENCES bike (id), 
	UNIQUE (uuid)
);
INSERT INTO "work_session" VALUES(1,'48d3ff39-6858-4bd8-8e64-592ab743fc8d','2026-08-19','2026-08-19',1,'Ultegra Di2 groupset',NULL,'2026-12-08T16:46:49Z',NULL,NULL);
INSERT INTO "work_session" VALUES(2,'ff11781c-b7da-40b1-8046-c651e62bdb8f','2026-08-19','2026-08-19',2,'GRX 1×12 groupset',NULL,'2026-12-08T16:46:49Z',NULL,NULL);
CREATE INDEX ix_import_batch_file_sha256 ON import_batch (file_sha256);
CREATE INDEX ix_ride_bike_sort ON ride (bike_id, sort_utc);
CREATE INDEX ix_installation_bike_id ON installation (bike_id);
CREATE INDEX ix_installation_component_id ON installation (component_id);
CREATE INDEX ix_installation_parent_component_id ON installation (parent_component_id);
CREATE UNIQUE INDEX uq_installation_open_bike_slot ON installation (bike_id, slot) WHERE removed_utc IS NULL AND voided_at IS NULL AND bike_id IS NOT NULL;
CREATE UNIQUE INDEX uq_installation_open_component ON installation (component_id) WHERE removed_utc IS NULL AND voided_at IS NULL;
CREATE UNIQUE INDEX uq_installation_open_parent_slot ON installation (parent_component_id, slot) WHERE removed_utc IS NULL AND voided_at IS NULL AND parent_component_id IS NOT NULL;
CREATE INDEX ix_event_component_action ON maintenance_event (component_id, action_code, sort_utc);
CREATE INDEX ix_ride_flag_ride_id ON ride_flag (ride_id);
CREATE INDEX ix_usage_adjustment_bike_id ON usage_adjustment (bike_id);
CREATE INDEX ix_usage_adjustment_component_id ON usage_adjustment (component_id);
CREATE INDEX ix_contribution_component ON usage_contribution (component_id, sort_utc);
CREATE TRIGGER trg_installation_overlap_ins BEFORE INSERT ON installation
    WHEN NEW.voided_at IS NULL
    BEGIN
        SELECT RAISE(ABORT, 'CONFLICT: component already installed in an overlapping period')
        WHERE EXISTS (SELECT 1 FROM installation i
                      WHERE i.component_id = NEW.component_id AND i.voided_at IS NULL
                        AND i.installed_utc < COALESCE(NEW.removed_utc, '9999-12-31T00:00:00Z')
                        AND NEW.installed_utc < COALESCE(i.removed_utc, '9999-12-31T00:00:00Z'));
        SELECT RAISE(ABORT, 'CONFLICT: slot already occupied in an overlapping period')
        WHERE EXISTS (SELECT 1 FROM installation i
                      WHERE i.voided_at IS NULL AND i.slot = NEW.slot
                        AND ((NEW.bike_id IS NOT NULL AND i.bike_id = NEW.bike_id)
                          OR (NEW.parent_component_id IS NOT NULL AND i.parent_component_id = NEW.parent_component_id))
                        AND i.installed_utc < COALESCE(NEW.removed_utc, '9999-12-31T00:00:00Z')
                        AND NEW.installed_utc < COALESCE(i.removed_utc, '9999-12-31T00:00:00Z'));
    END;
CREATE TRIGGER trg_installation_overlap_upd BEFORE UPDATE ON installation
    WHEN NEW.voided_at IS NULL
    BEGIN
        SELECT RAISE(ABORT, 'CONFLICT: component already installed in an overlapping period')
        WHERE EXISTS (SELECT 1 FROM installation i
                      WHERE i.id <> NEW.id AND i.component_id = NEW.component_id AND i.voided_at IS NULL
                        AND i.installed_utc < COALESCE(NEW.removed_utc, '9999-12-31T00:00:00Z')
                        AND NEW.installed_utc < COALESCE(i.removed_utc, '9999-12-31T00:00:00Z'));
        SELECT RAISE(ABORT, 'CONFLICT: slot already occupied in an overlapping period')
        WHERE EXISTS (SELECT 1 FROM installation i
                      WHERE i.id <> NEW.id AND i.voided_at IS NULL AND i.slot = NEW.slot
                        AND ((NEW.bike_id IS NOT NULL AND i.bike_id = NEW.bike_id)
                          OR (NEW.parent_component_id IS NOT NULL AND i.parent_component_id = NEW.parent_component_id))
                        AND i.installed_utc < COALESCE(NEW.removed_utc, '9999-12-31T00:00:00Z')
                        AND NEW.installed_utc < COALESCE(i.removed_utc, '9999-12-31T00:00:00Z'));
    END;
CREATE TRIGGER trg_bike_no_delete BEFORE DELETE ON bike
    WHEN EXISTS (SELECT 1 FROM ride WHERE bike_id = OLD.id)
      OR EXISTS (SELECT 1 FROM installation WHERE bike_id = OLD.id)
    BEGIN
        SELECT RAISE(ABORT, 'PROTECTED: bike has history; retire it instead');
    END;
CREATE TRIGGER trg_maintenance_no_delete BEFORE DELETE ON maintenance_event
    BEGIN
        SELECT RAISE(ABORT, 'PROTECTED: maintenance events are voided, not deleted');
    END;
CREATE INDEX ix_component_disposition_component_id ON component_disposition (component_id);
CREATE INDEX ix_product_compatibility_product_id ON product_compatibility (product_id);
CREATE INDEX ix_maintenance_event_work_session_id ON maintenance_event (work_session_id);
CREATE INDEX ix_consumable_txn_consumable_id ON consumable_txn (consumable_id);
CREATE INDEX ix_consumable_txn_work_session_id ON consumable_txn (work_session_id);
CREATE TRIGGER trg_consumable_tracking_mode_insert BEFORE INSERT ON consumable
            FOR EACH ROW WHEN NEW.tracking_mode NOT IN ('COUNTED','BULK')
            BEGIN SELECT RAISE(ABORT, 'INVALID: consumable.tracking_mode must be one of (COUNTED,BULK)'); END;
CREATE TRIGGER trg_consumable_tracking_mode_update BEFORE UPDATE ON consumable
            FOR EACH ROW WHEN NEW.tracking_mode NOT IN ('COUNTED','BULK')
            BEGIN SELECT RAISE(ABORT, 'INVALID: consumable.tracking_mode must be one of (COUNTED,BULK)'); END;
CREATE TRIGGER trg_component_disposition_no_delete BEFORE DELETE ON component_disposition
    BEGIN SELECT RAISE(ABORT, 'PROTECTED: disposition history cannot be deleted'); END;
CREATE INDEX ix_journal_entry_bike_id ON journal_entry (bike_id);
CREATE INDEX ix_journal_entry_component_id ON journal_entry (component_id);
CREATE TRIGGER trg_journal_entry_no_delete BEFORE DELETE ON journal_entry
    BEGIN SELECT RAISE(ABORT, 'PROTECTED: journal entries cannot be deleted; void them instead'); END;
CREATE INDEX ix_change_log_bike_id ON change_log (bike_id);
CREATE INDEX ix_change_log_component_id ON change_log (component_id);
CREATE TRIGGER trg_change_log_no_delete BEFORE DELETE ON change_log
    BEGIN SELECT RAISE(ABORT, 'PROTECTED: the change log cannot be deleted'); END;
CREATE TRIGGER trg_change_log_no_update BEFORE UPDATE ON change_log
    BEGIN SELECT RAISE(ABORT, 'PROTECTED: the change log cannot be changed'); END;
CREATE TRIGGER trg_purchase_bundle_no_delete BEFORE DELETE ON purchase_bundle
    BEGIN SELECT RAISE(ABORT, 'PROTECTED: bundles cannot be deleted; void them instead'); END;
CREATE INDEX ix_journal_entry_ride_id ON journal_entry (ride_id);
CREATE INDEX ix_reminder_snooze_component_id ON reminder_snooze (component_id);
CREATE INDEX ix_reminder_snooze_bike_id ON reminder_snooze (bike_id);
CREATE INDEX ix_journal_entry_incident_group ON journal_entry (incident_group);
CREATE TRIGGER trg_component_disposition_disposition_insert BEFORE INSERT ON component_disposition
            FOR EACH ROW WHEN NEW.disposition NOT IN ('STORED','AWAITING_SERVICE','RETIRED','DISCARDED','SOLD','VOIDED','IN_USE','WARRANTY_RETURN')
            BEGIN SELECT RAISE(ABORT, 'INVALID: component_disposition.disposition must be one of (STORED,AWAITING_SERVICE,RETIRED,DISCARDED,SOLD,VOIDED,IN_USE,WARRANTY_RETURN)'); END;
CREATE TRIGGER trg_component_disposition_disposition_update BEFORE UPDATE ON component_disposition
            FOR EACH ROW WHEN NEW.disposition NOT IN ('STORED','AWAITING_SERVICE','RETIRED','DISCARDED','SOLD','VOIDED','IN_USE','WARRANTY_RETURN')
            BEGIN SELECT RAISE(ABORT, 'INVALID: component_disposition.disposition must be one of (STORED,AWAITING_SERVICE,RETIRED,DISCARDED,SOLD,VOIDED,IN_USE,WARRANTY_RETURN)'); END;
CREATE INDEX ix_service_order_component_id ON service_order (component_id);
CREATE TRIGGER trg_service_order_no_delete BEFORE DELETE ON service_order
    BEGIN SELECT RAISE(ABORT, 'PROTECTED: service orders cannot be deleted; they are voided instead'); END;
CREATE INDEX ix_pick_list_item_list_code ON pick_list_item (list_code);
CREATE INDEX ix_component_component_type ON component (component_type);
CREATE TRIGGER trg_component_no_delete BEFORE DELETE ON component
    WHEN EXISTS (SELECT 1 FROM installation WHERE component_id = OLD.id)
      OR EXISTS (SELECT 1 FROM maintenance_event WHERE component_id = OLD.id)
      OR EXISTS (SELECT 1 FROM usage_contribution WHERE component_id = OLD.id)
    BEGIN
        SELECT RAISE(ABORT, 'PROTECTED: component has history; retire it instead');
    END;
CREATE TRIGGER trg_component_tire_setup_insert BEFORE INSERT ON component
            FOR EACH ROW WHEN NEW.tire_setup IS NOT NULL AND NEW.tire_setup NOT IN ('TUBE','TUBELESS','TUBULAR')
            BEGIN SELECT RAISE(ABORT, 'INVALID: component.tire_setup must be TUBE, TUBELESS or TUBULAR'); END;
CREATE TRIGGER trg_component_tire_setup_update BEFORE UPDATE ON component
            FOR EACH ROW WHEN NEW.tire_setup IS NOT NULL AND NEW.tire_setup NOT IN ('TUBE','TUBELESS','TUBULAR')
            BEGIN SELECT RAISE(ABORT, 'INVALID: component.tire_setup must be TUBE, TUBELESS or TUBULAR'); END;
CREATE INDEX ix_component_bundle_id ON component (bundle_id);
CREATE TRIGGER trg_component_disposition_insert BEFORE INSERT ON component
            FOR EACH ROW WHEN NEW.disposition NOT IN ('STORED','AWAITING_SERVICE','RETIRED','DISCARDED','SOLD','VOIDED','IN_USE','WARRANTY_RETURN')
            BEGIN SELECT RAISE(ABORT, 'INVALID: component.disposition must be one of (STORED,AWAITING_SERVICE,RETIRED,DISCARDED,SOLD,VOIDED,IN_USE,WARRANTY_RETURN)'); END;
CREATE TRIGGER trg_component_disposition_update BEFORE UPDATE ON component
            FOR EACH ROW WHEN NEW.disposition NOT IN ('STORED','AWAITING_SERVICE','RETIRED','DISCARDED','SOLD','VOIDED','IN_USE','WARRANTY_RETURN')
            BEGIN SELECT RAISE(ABORT, 'INVALID: component.disposition must be one of (STORED,AWAITING_SERVICE,RETIRED,DISCARDED,SOLD,VOIDED,IN_USE,WARRANTY_RETURN)'); END;
CREATE INDEX ix_component_type_label ON component (component_type, label);
CREATE UNIQUE INDEX uq_rule_bike_code ON service_rule (bike_id, rule_code) WHERE bike_id IS NOT NULL;
CREATE UNIQUE INDEX uq_rule_component_code ON service_rule (component_id, rule_code) WHERE component_id IS NOT NULL;
CREATE UNIQUE INDEX uq_rule_type_code ON service_rule (component_type, rule_code) WHERE component_type IS NOT NULL;
CREATE TRIGGER trg_service_rule_requires_setup_insert BEFORE INSERT ON service_rule
        FOR EACH ROW WHEN NEW.requires_setup IS NOT NULL AND NEW.requires_setup NOT IN ('TUBE','TUBELESS','TUBULAR','ELECTRONIC','MECHANICAL')
        BEGIN SELECT RAISE(ABORT, 'INVALID: service_rule.requires_setup must be TUBE, TUBELESS, TUBULAR, ELECTRONIC or MECHANICAL'); END;
CREATE TRIGGER trg_service_rule_requires_setup_update BEFORE UPDATE ON service_rule
        FOR EACH ROW WHEN NEW.requires_setup IS NOT NULL AND NEW.requires_setup NOT IN ('TUBE','TUBELESS','TUBULAR','ELECTRONIC','MECHANICAL')
        BEGIN SELECT RAISE(ABORT, 'INVALID: service_rule.requires_setup must be TUBE, TUBELESS, TUBULAR, ELECTRONIC or MECHANICAL'); END;
COMMIT;
