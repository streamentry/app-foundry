-- Store-screenshot data for CareLedger. Fictional providers and first names only. Dates around 2026-12-17.
DELETE FROM bill_steps; DELETE FROM bill_events; DELETE FROM bills; DELETE FROM expenses; DELETE FROM tasks; DELETE FROM recipients; DELETE FROM settings;
INSERT INTO settings(id,currency,setup_done) VALUES (1,'USD',1);
INSERT INTO recipients(id,name,position) VALUES ('r1','Mum',0),('r2','Dad',1);

-- Matched station: three bills with statements, so the difference chips show.
INSERT INTO bills VALUES ('b1','r1','Lakeside Clinic','2026-11-10','2026-11-28',48000,21050,'2026-12-24','matched',48000,30000,24000,6000,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO bill_events VALUES ('e1','b1',0,'2026-11-28','created','Bill received'),('e2','b1',1,'2026-12-02','statement','Statement entered, matched');
INSERT INTO bills VALUES ('b2','r2','Northside Imaging','2026-11-18','2026-12-01',36500,9500,'2027-01-05','pay',36500,22000,12500,9500,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO bill_events VALUES ('e3','b2',0,'2026-12-01','created','Bill received'),('e4','b2',1,'2026-12-05','statement','Statement entered, matched'),('e5','b2',2,'2026-12-05','state','To pay');
INSERT INTO bills VALUES ('b3','r1','Hillcrest Physio','2026-11-20','2026-12-04',18000,2000,'2027-01-10','matched',18000,12000,8000,4000,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO bill_events VALUES ('e6','b3',0,'2026-12-04','created','Bill received'),('e7','b3',1,'2026-12-08','statement','Statement entered, matched');

-- Appeal station: one bill mid-appeal with a checklist and a date the user set.
INSERT INTO bills VALUES ('b4','r1','Riverview Hospital','2026-10-28','2026-11-15',150000,125050,NULL,'appealPrep',150000,90000,70000,20000,NULL,NULL,NULL,NULL,NULL,'2026-12-22',NULL,NULL);
INSERT INTO bill_events VALUES ('e8','b4',0,'2026-11-15','created','Bill received'),('e9','b4',1,'2026-11-20','statement','Statement entered, matched'),('e10','b4',2,'2026-11-20','state','Has a question'),('e11','b4',3,'2026-11-21','appeal','Appeal-by date set to 2026-12-22'),('e12','b4',4,'2026-12-03','state','Appeal prep'),('e13','b4',5,'2026-12-10','note','Called billing office, reference noted');
INSERT INTO bill_steps VALUES ('s1','b4',0,'Call and note the reference number',1),('s2','b4',1,'Ask for an itemized bill',1),('s3','b4',2,'Gather the statement',1),('s4','b4',3,'Write the letter',0),('s5','b4',4,'Send it',0),('s6','b4',5,'Follow up',0);

-- Received and Closed stations.
INSERT INTO bills VALUES ('b5','r2','Bayview Lab','2026-12-08','2026-12-15',8400,8400,'2027-01-12','received',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO bill_events VALUES ('e14','b5',0,'2026-12-15','created','Bill received');
INSERT INTO bills VALUES ('b6','r2','Elm Street Pharmacy','2026-10-30','2026-11-02',3000,1000,NULL,'paid',3000,3000,2000,1000,'2026-11-12',1000,'card','',NULL,NULL,NULL,NULL);
INSERT INTO bill_events VALUES ('e15','b6',0,'2026-11-02','created','Bill received'),('e16','b6',1,'2026-11-05','statement','Statement entered, matched'),('e17','b6',2,'2026-11-05','state','To pay'),('e18','b6',3,'2026-11-12','payment','Paid');

-- Care expenses this month.
INSERT INTO expenses VALUES ('x1','r1','2026-12-02','transport',2450,'Anna',''),('x2','r1','2026-12-05','pharmacy',3899,'Ben','Refill'),('x3','r2','2026-12-09','supplies',5620,'Anna','Grab bars'),('x4','r1','2026-12-12','homeHelp',12000,'Ben','Tuesday visit'),('x5','r2','2026-12-15','transport',1800,'Anna','');

-- Tasks.
INSERT INTO tasks VALUES ('t1','Refill prescriptions','2026-12-19','monthly',19,0,NULL),('t2','Call the plan about the letter','2026-12-18','none',18,0,NULL),('t3','Book follow-up visit','2026-12-23','none',23,0,NULL);
