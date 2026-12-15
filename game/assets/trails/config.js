// Local attack seconds, base dimension in world units, speed in world units/s.
// Secondary anchor points toward the inside of a long striking surface.
const trailConfig=(()=>{
 const off=reason=>({reason,tracks:[]});
 const band=(source,start,end,size,speed,shape,inner=null,lane=0)=>({source,start,end,size,speed,shape,inner,lane});
 const one=(...args)=>({tracks:[band(...args)]});
 const group=(...tracks)=>({tracks});
 const pilot={
  '3s2':one('Club',.245,.415,.84,1.35,'slam','grip'),
  '5s4':group(...[.354,.614,.874,1.134,1.394].flatMap(t=>[
   band('left',t-.135,t+.082,.37,1.65,'turn','LShin')])),
  '4b2':one('fin',.012,.186,.65,1.12,'fin','TailTip'),
  '8s2':group(band('NearHand',.12,.562,.48,1.01,'whip','NearForearm'),band('FarHand',.136,.55,.44,1.15,'whip','FarForearm',1)),
  '6b1':one('trunk',.012,.162,.42,.68,'curl','TrunkCurl'),
  '1s2':one('Shell',.185,.49,.95,.84,'roll')
 };
 for(const entry of Object.values(pilot))entry.pilot=true;
 const all={
  ...pilot,
  '1b1':one('muzzle',.008,.12,.33,.62,'jab'),
  '1b2':one('ForeR',.022,.15,.28,.52,'paw'),
  '1b3':one('ForeL',.014,.175,.34,.58,'low'),
  '1b4':one('shellRim',.043,.201,.69,.76,'body','Shell'),
  '1s1':one('muzzle',.11,.345,.57,1.1,'dive','Head'),
  '1s3':one('shellRim',.09,.472,.93,1.45,'comet','Shell'),
  '1s4':off('Кокос уже обозначает полёт, короткое движение лапы теряется под снарядом.'),
  '2b1':one('snout',.008,.128,.31,.52,'jab','neck'),
  '2b2':one('snout',.033,.159,.35,.47,'snap','neck'),
  '2b3':one('wing',.025,.197,.57,1.05,'bank','neck'),
  '2b4':one('snout',.023,.173,.4,.76,'rise','neck'),
  '2s1':one('snout',.052,.233,.54,1.07,'bite','neck'),
  '2s2':one('rudder',.065,.36,.63,1.21,'turn','aft'),
  '2s3':off('Короткая отдача пуска вдоль оси корпуса. Сохраняем видимость ракеты.'),
  '2s4':off('У залпа уже есть ракетные следы. Винты не являются ударной частью.'),
  '3b1':one('Club',.023,.173,.42,1.33,'side','grip'),
  '3b2':one('Club',.036,.19,.46,1.32,'vertical','grip'),
  '3b3':one('woodTop',.021,.151,.32,.82,'jab'),
  '3b4':one('woodToe',.03,.184,.3,.85,'kick'),
  '3s1':one('Club',.191,.377,.49,1.55,'pitch','grip'),
  '3s3':one('woodCore',.159,.599,.79,.93,'roll'),
  '3s4':group(...[.18,.48,.78,1.08,1.38].map(t=>band('Club',t+.003,t+.29,.42,1.87,'turn','grip'))),
  '4b1':one('nose',.009,.143,.4,.85,'jab','Head'),
  '4b3':one('shoe',.024,.171,.41,1.16,'low'),
  '4b4':one('rightShoe',.017,.17,.43,.93,'kick'),
  '4s1':one('nose',.09,.366,.55,1.05,'bite','Head'),
  '4s2':one('fin',.082,.39,.76,1.52,'fin','TailTip'),
  '4s3':group(...[.2,.4,.6].map((t,j)=>band(j===1?'shoe':'rightShoe',t-.097,t+.069,.46,1.45,'turn'))),
  '4s4':group(band('shoe',.038,.283,.49,1.2,'front'),band('rightBack',.565,.927,.53,1.17,'rear')),
  '5b1':one('left',.01,.209,.31,1.33,'turn','LShin'),
  '5b2':one('right',.136,.43,.33,1.02,'leap','RShin'),
  '5b3':one('right',.171,.53,.35,1.25,'turn','RShin'),
  '5b4':one('cupEdge',.302,.481,.27,1.14,'bow'),
  '5s1':group(...[.315,.835,1.355].map(t=>band('right',t-.156,t+.077,.37,1.26,'leap','RShin'))),
  '5s2':one('cupEdge',.194,.429,.48,.98,'cup'),
  '5s3':off('Бабочки уже дают самостоятельную траекторию.'),
  '6b2':one('tusk',.029,.184,.42,.71,'rise','ElephantHead'),
  '6b3':one('sandal',.021,.182,.49,.79,'low'),
  '6b4':one('shoulderRim',.021,.191,.84,.59,'body'),
  '6s1':one('trunk',.636,.899,.44,1.22,'curl','TrunkCurl'),
  '6s2':one('sandal',.272,1.09,.56,.93,'slide'),
  '6s3':one('cactusRim',.145,.492,.98,1.18,'drop','Cactus'),
  '6s4':off('Цветение и три наземные зоны уже читаются без движения ударной части.'),
  '7b1':one('fan',.039,.319,.63,1.29,'fin','TailFin'),
  '7b2':one('forehead',.018,.187,.48,.72,'ram'),
  '7b3':one('claw',.052,.231,.4,.88,'paw'),
  '7b4':one('belly',.063,.249,.79,.65,'body'),
  '7s1':off('При выдохе основное движение принадлежит пузырю.'),
  '7s2':group(band('claw',.099,.28,.46,1.15,'paw'),band('fan',.293,.549,.66,1.44,'turn','TailFin')),
  '7s3':group(band('Body',.168,.446,.72,1.23,'dive'),band('belly',.493,.666,.81,1.06,'drop')),
  '7s4':group(...[.48,.74,.9].map(t=>band('fan',t-.104,t+.049,.51,1.23,'fin','TailFin'))),
  '8b1':one('NearHand',.037,.192,.32,.67,'jab','NearForearm'),
  '8b2':one('FarHand',.046,.237,.34,.73,'rise','FarForearm'),
  '8b3':one('heel',.065,.263,.49,.84,'low'),
  '8b4':one('push',.091,.284,.53,.87,'kick'),
  '8s1':group(...[.48,.82,1.16].map(t=>band('NearFoot',t-.112,t+.009,.55,1.42,'stomp'))),
  '8s3':group(band('Chest',.289,.896,.69,1.17,'swing','NearHand'),band('NearHand',.31,.619,.28,1.72,'leap','NearForearm',1)),
  '8s4':off('Сохраняем отдельное движение корней и подсветку ладоней.')
 };
 return all
})();
