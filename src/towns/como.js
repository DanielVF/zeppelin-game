// Shore coordinates are local metres from the landing at Piazza Cavour.
export default {
  name:'Como',east:-10800,north:-14600,angle:0,seed:1911,
  promenade:'Lungolago · Piazza Cavour',district:'Città murata',
  quays:[
    {left:-535,right:-163,front:-164,back:70,height:7},
    {left:-163,right:143,front:-6,back:94,height:6,opening:[-35,48]},
    {left:143,right:328,front:-98,back:78,height:8},
    {left:328,right:375,front:-302,back:50,height:9}
  ],
  waterFront:-350,
  footprint:[
    [-540,363,-170,330],[-385,363,330,420],[-265,363,420,525],
    [310,410,-340,0],[-1050,-900,-655,-400]
  ],
  streetHeight:23,
  steps:[[-35,-6,78,6]],
  piers:[[-302,-164],[-97,-6],[24,-6],[218,-98]],
  style:{floors:[3,5],lotWidth:23,sideDensity:.82},
  // Rows have staggered ends and leave space for the cathedral and piazza.
  blocks(random,block){
    for(const [a,c] of [[-500,-389],[-374,-272],[-256,-164],[-148,-65],[-47,38],[56,151],[166,247],[264,350]]){
      if(c<=-164)block(a,c,-115+random()*17,7,7.25)
      if(c<=-164||a>=56)block(a,c,27,101+random()*12,8.3)
      if(c<=-65||a>=264)block(a,c,130,224,8.3)
      if(a!==56)block(a,c,242+random()*10,319,8.3)
      if(a>=-374)block(a,c,338,393+random()*17,8.3)
      if(a>=-256&&a!==-47)block(a,c,427,484+random()*39,8.3)
    }
  },
  views:{
    water:[-40,-382,10,60,135,30,1.42],
    gondola:[-240,-880,82,20,120,15,1.55],
    aerial:[-320,-800,647,-10,135,8,1.22],
    villa:[-545,-580,42,-974,-544,20,1.8]
  }
}
