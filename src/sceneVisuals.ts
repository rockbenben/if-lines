export interface SceneArtwork {
  file: string;
  alt: string;
  focalPoint?: string;
  ending?: Omit<SceneArtwork, 'ending' | 'cover' | 'selection'>;
  cover?: Omit<SceneArtwork, 'ending' | 'cover' | 'selection'>;
  selection?: Omit<SceneArtwork, 'ending' | 'cover' | 'selection'>;
}

/**
 * 场景插图登记表：按场景 ID 关联 `src/assets/scenes/<file>.webp`。
 * 后续补充画面时，只需把 `.webp` 图片放入 `src/assets/scenes/`，再在这里加一行即可：
 *   mySceneId: { file: 'mySceneId', alt: '画面内容描述。', focalPoint: 'center 25%' },
 */
export const sceneArtwork: Record<string, SceneArtwork> = {
  firstCampusTrip: {
    file: 'firstCampusTrip',
    alt: '家人和新生在门口看手机，旁边放着准备带走的行李。',
    focalPoint: 'center 22%',
    selection: {
      file: 'firstCampusTrip-selection',
      alt: '家门口放着准备出发的行李箱和背包，日光落在地上。',
      focalPoint: '50% 70%',
    },
  },
  campusRideFromStation: {
    file: 'campusRideFromStation',
    alt: '一位新生拉着行李箱，在宽阔的高铁站出站大厅张望。',
    focalPoint: 'center 25%',
  },
  askCampusDirections: {
    file: 'askCampusDirections-brothers',
    alt: '放下行李后，新生和哥哥在两栋宿舍楼之间的岔路口停下。',
    focalPoint: 'center 24%',
  },
  campusParcelOfficeClosed: {
    file: 'campusParcelOfficeClosed',
    alt: '天色已暗，新生拉着行李箱，站在已经关门的校园快递点外。',
    focalPoint: '38% 25%',
  },
  campusCheckInWithVolunteers: {
    file: 'campusCheckInWithVolunteers',
    alt: '新生带着行李来到体育馆内的报到桌前，一位志愿者正在等候。',
    focalPoint: '76% 30%',
  },
  campusFirstMeal: {
    file: 'campusFirstMeal',
    alt: '新生站在宿舍门边，望向走廊里正准备结伴出门的同学。',
    focalPoint: '80% 27%',
  },
  uninstallCollegeGames: {
    file: 'uninstallCollegeGames',
    alt: '宿舍窗外天已黑，一名学生坐在电脑前，桌上放着手机和课本。',
    focalPoint: 'center 25%',
  },
  pickupSchool: {
    file: 'pickupSchool',
    alt: '工作中的家长坐在办公桌前，抬头看已经过了三点的钟。',
    focalPoint: '51% 25%',
  },
  schoolSchedule: {
    file: 'schoolSchedule',
    alt: '家长手持手机，桌上的排班表标出了两个需要接孩子的日子。',
    focalPoint: '52% 25%',
  },
  careWork: {
    file: 'careWork',
    alt: '两位家长坐在餐桌边看排班表，旁边椅子上放着孩子的书包。',
    focalPoint: '61% 25%',
  },
  flexShift: {
    file: 'flexShift',
    alt: '早晨，一位家长陪背小书包的孩子走到学校门口。',
    focalPoint: 'center 25%',
  },
  tryEarlierShiftAfterCare: {
    file: 'tryEarlierShiftAfterCare',
    alt: '家长在家用手机查看招聘消息，不远处放着孩子的书包。',
    focalPoint: 'center 25%',
  },
  signChildUpForLego: {
    file: 'signChildUpForLego',
    alt: '父亲坐在孩子身旁，孩子面前摆着平板和外接键盘。',
    focalPoint: '39% 25%',
  },
  studyBetweenChildcare: {
    file: 'studyBetweenChildcare',
    alt: '照看孩子的父亲坐在桌边，桌上有奶瓶和合起的笔记本。',
    focalPoint: '53% 25%',
  },
  takeInPartnersChildren: {
    file: 'takeInPartnersChildren',
    alt: '书馆里，两位合伙人坐在摆着儿童读物的书架旁交谈。',
    focalPoint: '67% 25%',
  },
  shareHomeAfterHospital: {
    file: 'shareHomeAfterHospital',
    alt: '两位家长坐在家里交谈，近处放着孩子们用过的地铺。',
    focalPoint: 'center 25%',
  },
  recordChildsCodingLesson: {
    file: 'recordChildsCodingLesson',
    alt: '暑假里，父亲在窗边看着孩子用平板做编程练习。',
    focalPoint: '65% 25%',
  },
  waitAtSchoolGate: {
    file: 'waitAtSchoolGate',
    alt: '傍晚，一名老师陪最后一个没被接走的孩子等在校门口。',
    focalPoint: '44% 25%',
  },
  renewAfterschoolCare: {
    file: 'renewAfterschoolCare',
    alt: '放学时，一名背书包的孩子在校门旁望向前方的一小队学生。',
    focalPoint: 'center 25%',
  },
  planHighSchoolReentry: {
    file: 'planHighSchoolReentry',
    alt: '离第二次高考还有一个月，复读生看着桌上摊开的理综卷和待做试卷。',
    focalPoint: '54% 25%',
  },
  major: {
    file: 'major',
    alt: '填志愿前，父亲和孩子并排看着桌上的专业资料。',
    focalPoint: '50% 25%',
    cover: {
      file: 'major-cover',
      alt: '志愿表、铅笔、电路板和书本放在一起。',
      focalPoint: 'center',
    },
  },
  majorTalk: {
    file: 'majorTalk',
    alt: '一名大学生独自坐着，低头看手里还没拨出去的手机。',
    focalPoint: '54% 25%',
  },
  leaveCollege: {
    file: 'leaveCollege',
    alt: '还在读本科的学生坐在教室里，桌前放着两叠学习资料。',
    focalPoint: 'center 25%',
  },
  graduateWork: {
    file: 'graduateWork',
    alt: '毕业生在桌前整理简历和作品，手边放着作品夹。',
    focalPoint: '58% 25%',
  },
  chooseLiberalArtsCollege: {
    file: 'chooseLiberalArtsCollege',
    alt: '复读后的学生独自在家看选校资料，手边是一本翻开的介绍册。',
    focalPoint: '60% 25%',
  },
  abroadWork: {
    file: 'abroadWork',
    alt: '临近毕业的留学生在桌前整理作品材料，窗外是异国街区。',
    focalPoint: '54% 25%',
  },
  planMakeupStudyAfterSigning: {
    file: 'planMakeupStudyAfterSigning',
    alt: '已签下美妆岗位的毕业生在桌前翻学习资料，旁边放着化妆刷。',
    focalPoint: '52% 25%',
  },
  borrowPC: {
    file: 'borrowPC',
    alt: '一名孩子在表哥家的旧台式电脑旁，看着还放在原处的显示器和键盘。',
    focalPoint: '55% 25%',
    selection: {
      file: 'borrowPC-selection',
      alt: '窗边的书桌上摊开一本画着方格的练习本，旁边放着铅笔。',
      focalPoint: '50% 62%',
    },
  },
  submitCodingCampGame: {
    file: 'submitCodingCampGame',
    alt: '小学生坐在学校机房里，面前是还在制作的捡金币游戏。',
    focalPoint: '55% 25%',
  },
  chooseLanguageStudiesAfterContest: {
    file: 'chooseLanguageStudiesAfterContest',
    alt: '准备升学的中学生坐在课桌前，面前放着竞赛练习和外语课本。',
    focalPoint: '52% 25%',
  },
  examReturn: {
    file: 'examReturn',
    alt: '一名高三学生回到教室，翻看课桌上摊开的理科练习。',
    focalPoint: '52% 25%',
  },
  tryContest: {
    file: 'tryContest',
    alt: '初中生坐在家中旧电脑前，键盘旁摊着自学时用的书。',
    focalPoint: '54% 26%',
  },
  leaveConsultingForChildcare: {
    file: 'leaveConsultingForChildcare',
    alt: '夫妻在家并排看着桌上的排班资料，近处放着孩子的小水杯。',
    focalPoint: 'center 25%',
  },
  uniform: {
    file: 'uniform',
    alt: '家长摊开孩子已有的冬季校服，低头看着短了的袖口。',
    focalPoint: '50% 25%',
  },
  schoolMeal: {
    file: 'schoolMeal',
    alt: '小学生站在食堂入口附近，望着午间的取餐队伍。',
    focalPoint: '48% 25%',
  },
  mealAtSchool: {
    file: 'mealAtSchool',
    alt: '家长坐在桌旁，手边放着合盖饭盒，正接听学校来电。',
    focalPoint: '50% 25%',
  },
  retrieveNovel: {
    file: 'retrieveNovel',
    alt: '下课后，学生站在教室门边望着老师手里的小说。',
    focalPoint: '46% 25%',
  },
  studyForNovel: {
    file: 'studyForNovel',
    alt: '一名学生坐在课桌前，面前摊着还没有写完的数学练习。',
    focalPoint: '48% 25%',
  },
  retireClass: {
    file: 'retireClass',
    alt: '一名退休居民站在社区教室门口，朝里面的课桌看。',
    focalPoint: '46% 25%',
  },
  retireTeach: {
    file: 'retireTeach',
    alt: '练过太极的退休居民等在社区活动室外，里面留着一片空场地。',
    focalPoint: '47% 25%',
  },
  stayAfterFactory: {
    file: 'stayAfterFactory',
    alt: '在皋兰住了多年的退休居民坐在家中窗边，窗外是居民楼和远处的山。',
    focalPoint: '47% 25%',
  },
  teachFlute: {
    file: 'teachFlute',
    alt: '老年学员在社区教室拿着一支葫芦丝，旁边有相熟的邻居。',
    focalPoint: '62% 25%',
  },
  cubeRace: {
    file: 'cubeRace',
    alt: '一位老年学员看着桌上刚复原的三阶魔方。',
    focalPoint: '50% 25%',
  },
  chooseSinging: {
    file: 'chooseSinging',
    alt: '退休学员坐在试听教室里，身旁还有几位同学和一架钢琴。',
    focalPoint: '55% 25%',
  },
  startChoirAfterRetirement: {
    file: 'startChoirAfterRetirement',
    alt: '几位声乐班学员课后围着一张桌子，等着一起商量组队。',
    focalPoint: '52% 25%',
  },
  mountain: {
    file: 'mountain',
    alt: '到泰山游玩的旅客停在有台阶的山路上，远处可见索道方向。',
    focalPoint: '44% 25%',
  },
  mountainBusAfterWalking: {
    file: 'mountainBusAfterWalking',
    alt: '下山的旅客走到中天门附近的候车处，望向停靠的大巴。',
    focalPoint: '51% 25%',
  },
  takeKitten: {
    file: 'takeKitten',
    alt: '一只很小的幼猫待在铺布的纸箱里，两名学生在箱边俯身看它。',
    focalPoint: '50% 25%',
    cover: {
      file: 'takeKitten-cover',
      alt: '一只小猫从铺有绿布的纸箱里探出头。',
      focalPoint: 'center',
    },
  },
  catSurgery: {
    file: 'catSurgery',
    alt: '宠物诊室里，一只猫安静地待在垫子上，主人站在旁边。',
    focalPoint: '48% 25%',
  },
  postAboutCatsRecovery: {
    file: 'postAboutCatsRecovery',
    alt: '猫蜷在桌边的毯子上休息，主人坐在电脑前准备写帖。',
    focalPoint: '50% 25%',
  },
  communityWard: {
    file: 'communityWard',
    alt: '母亲坐在窗边的椅子上，一位家人在近处陪着她。',
    focalPoint: '42% 25%',
  },
  sortKeepsakes: {
    file: 'sortKeepsakes',
    alt: '家人站在旧房间里的柜子旁，望着仍放在原处的盒子和物件。',
    focalPoint: '47% 25%',
    cover: {
      file: 'sortKeepsakes-cover',
      alt: '阳光照在木柜和打开的盒子上，盒子里叠放着一件旧毛衣。',
      focalPoint: 'center',
    },
  },
  marriage: {
    file: 'marriage',
    alt: '两个人靠在家中桌旁，面前摆着尚未收好的登记材料和一张请柬样卡。',
    focalPoint: '52% 25%',
    cover: {
      file: 'marriage-cover',
      alt: '两本红色结婚证样册和一份用缎带扎住的请柬。',
      focalPoint: 'center',
    },
  },
  afterCeremony: {
    file: 'afterCeremony',
    alt: '仪式过后，两个人坐在家里，桌前放着婚礼用过的一小束花。',
    focalPoint: '50% 25%',
  },
  ceremony: {
    file: 'ceremony',
    alt: '一对伴侣翻看桌上的记录本和红色登记证，商量还要不要办仪式。',
    focalPoint: '54% 25%',
  },
  extraWeddingCost: {
    file: 'extraWeddingCost',
    alt: '一名男子接着电话，桌上摊开手写的婚事开支记录。',
    focalPoint: '52% 25%',
  },
  leaveAfterWedding: {
    file: 'leaveAfterWedding',
    alt: '一名男子坐在家里看着桌上的手机和待处理的工作资料。',
    focalPoint: '50% 25%',
  },
  returnFromLeave: {
    file: 'returnFromLeave',
    alt: '一名返岗的员工坐在办公桌边，手边是装着吸奶用品的小包。',
    focalPoint: '56% 25%',
  },
  pregnantCommute: {
    file: 'pregnantCommute',
    alt: '一位通勤者坐在车厢里，手搭在包上，望着早晨的窗外。',
    focalPoint: '46% 25%',
  },
  hideQuit: {
    file: 'hideQuit',
    alt: '离职后仍住出租屋的女子坐在窗边，手机放在手边。',
    focalPoint: '49% 25%',
  },
  parenthood: {
    file: 'parenthood',
    alt: '伴侣两人坐在餐桌边，面前是两只杯子和一本合起的本子。',
    focalPoint: '49% 25%',
    cover: {
      file: 'parenthood-cover',
      alt: '浅色洗手台旁放着一支验孕棒。',
      focalPoint: 'center',
    },
  },
  unexpectedBaby: {
    file: 'unexpectedBaby',
    alt: '一名女子坐在家里，手机和一支试纸放在手边。',
    focalPoint: '56% 25%',
  },
  reconnect: {
    file: 'reconnect',
    alt: '多年未联络的人翻看旧寝室合照，手机还放在旁边。',
    focalPoint: '58% 25%',
  },
  reconnectAfterReply: {
    file: 'reconnectAfterReply',
    alt: '一名年轻人握着手机，窗边桌上放着耳机。',
    focalPoint: '52% 25%',
  },
  firstHoliday: {
    file: 'firstHoliday',
    alt: '两个人坐在家中桌边，桌上有围巾和旅行袋，墙上挂着日历。',
    focalPoint: '50% 25%',
  },
  holiday: {
    file: 'holiday',
    alt: '春节前，两人把手机、日历和纸张放在餐桌上，核对彼此的时间。',
    focalPoint: '50% 25%',
  },
  limitFamilySupport: {
    file: 'limitFamilySupport',
    alt: '家人坐在老屋的桌边，抬头看向墙顶的水渍。',
    focalPoint: '42% 25%',
  },
  routeFamilyRequests: {
    file: 'routeFamilyRequests',
    alt: '一对伴侣坐在家中桌旁，手边的手机还没有拨号。',
    focalPoint: '53% 25%',
  },
  acceptPartnerSalary: {
    file: 'acceptPartnerSalary',
    alt: '两个人坐在小桌边，其中一人的工资卡还拿在自己手里。',
    focalPoint: '50% 25%',
    cover: {
      file: 'acceptPartnerSalary-cover',
      alt: '家用账单和钞票收在分格盒里，旁边放着两只信封。',
      focalPoint: 'center',
    },
  },
  splitHouseholdCosts: {
    file: 'splitHouseholdCosts',
    alt: '两个人看着桌上摊开的家庭账本和几张单据，手边分别放着卡。',
    focalPoint: '50% 25%',
  },
  mortgage: {
    file: 'mortgage',
    alt: '一名住户坐在桌前看房贷资料，顺着门口能看到空次卧。',
    focalPoint: '50% 25%',
  },
  meetSpareRoomTenant: {
    file: 'meetSpareRoomTenant',
    alt: '住户坐在电脑旁，面朝自家客厅和厨房。',
    focalPoint: '50% 25%',
  },
  extendStudy: {
    file: 'extendStudy',
    alt: '一名本科生坐在校园书桌前，面前是课程资料和一份尚待整理的申请。',
    focalPoint: '40% 25%',
  },
  reapplyAfterWorking: {
    file: 'reapplyAfterWorking',
    alt: '下班后，一名上班族在桌前翻学习资料，工牌反扣在一旁。',
    focalPoint: '49% 25%',
  },
  afterPhD: {
    file: 'afterPhD',
    alt: '一名学生坐在窗边，面前摆着两份合起的资料。',
    focalPoint: '45% 25%',
  },
  changeAdvisor: {
    file: 'changeAdvisor',
    alt: '一名研究生坐在学院走廊的长椅上，手里拿着资料。',
    focalPoint: '47% 25%',
  },
  gradExam: {
    file: 'gradExam',
    alt: '下班后，一名备考者在灯下把工作用品放到一旁，桌上还摊着复习书。',
    focalPoint: '49% 25%',
    cover: {
      file: 'gradExam-cover',
      alt: '清晨窗边，闹钟旁摞着贴了标签的备考书。',
      focalPoint: 'center',
    },
  },
  coverPhd: {
    file: 'coverPhd',
    alt: '一名年轻父亲坐在家中，桌上放着研究资料和孩子的水杯。',
    focalPoint: '50% 25%',
  },
  setDeliveryShiftLimit: {
    file: 'setDeliveryShiftLimit',
    alt: '一名骑手坐在路边看手机，旁边停着装有保温箱的车。',
    focalPoint: '49% 25%',
  },
  firstLayoff: {
    file: 'firstLayoff',
    alt: '一名员工留在办公室，面前的桌上放着文件夹，同事工位已经空下来。',
    focalPoint: '48% 25%',
    cover: {
      file: 'firstLayoff-cover',
      alt: '空出的一排办公桌上，靠前的桌面放着一只收纳纸箱。',
      focalPoint: 'center',
    },
  },
  afterHometown: {
    file: 'afterHometown',
    alt: '一名求职者坐在桌前，简历还摊在桌上，窗外是县城边缘的街区。',
    focalPoint: '51% 25%',
  },
  hometownIncome: {
    file: 'hometownIncome',
    alt: '一名返乡者在家里翻看备考资料，窗外是县城的老房子。',
    focalPoint: '50% 25%',
  },
  secondLayoff: {
    file: 'secondLayoff',
    alt: '春节前，一名女子坐在桌前看手机，旁边放着可以带回家的旅行袋。',
    focalPoint: '50% 25%',
  },
  exploreYoga: {
    file: 'exploreYoga',
    alt: '一名平时练瑜伽的人停在场馆门口，望向室内铺着垫子的练习区。',
    focalPoint: '40% 25%',
  },
  writeAfterYogaTrial: {
    file: 'writeAfterYogaTrial',
    alt: '一名女子坐在家中电脑前，桌旁放着读过的书，屏幕上还没有成文的帖子。',
    focalPoint: '53% 25%',
  },
  learnToCookAtHome: {
    file: 'learnToCookAtHome',
    alt: '下班回家的人站在厨房门边，母亲正在灶台旁准备做饭。',
    focalPoint: '55% 25%',
  },
  latePartner: {
    file: 'latePartner',
    alt: '两位老人坐在桌边交谈，面前是两只杯子和还没记完的本子。',
    focalPoint: '42% 25%',
  },
  elderTrust: {
    file: 'elderTrust',
    alt: '一名独居老人坐在客厅里，低头看着桌上的联系电话和空白资料。',
    focalPoint: '50% 25%',
  },
  signAfterFall: {
    file: 'signAfterFall',
    alt: '几个人围坐在老人身旁，待签的文件还放在桌上。',
    focalPoint: '50% 25%',
  },
  careHomeRoom: {
    file: 'careHomeRoom',
    alt: '一位老人站在单间门口，望向室内的床和椅子。',
    focalPoint: '49% 25%',
  },
  salesAfterDebt: {
    file: 'salesAfterDebt',
    alt: '原来的公司关停后，一名求职者坐在桌前看销售岗位的资料。',
    focalPoint: '51% 25%',
  },
  moveSalesJob: {
    file: 'moveSalesJob',
    alt: '一名销售从业者在桌上摊开工作记录和一份还待处理的求职材料。',
    focalPoint: '50% 25%',
  },
  restartBusiness: {
    file: 'restartBusiness',
    alt: '一名有工作的人坐在桌前，看着原有工作本和一张已经合起的账册。',
    focalPoint: '50% 25%',
  },
  hireAfterRestartingBusiness: {
    file: 'hireAfterRestartingBusiness',
    alt: '重新开公司的两个人坐在简朴的办公室，面前放着空白的用工资料。',
    focalPoint: '52% 25%',
  },
  debt: {
    file: 'debt',
    alt: '一名上班族坐在光线渐暗的房间里，手边是账本和手机。',
    focalPoint: '50% 25%',
    cover: {
      file: 'debt-cover',
      alt: '计算器、还款单和几枚硬币散放在深红色平面上。',
      focalPoint: 'center',
    },
  },
  changeSpendingAfterCardDebt: {
    file: 'changeSpendingAfterCardDebt',
    alt: '一名住户坐在桌边，手边放着四张卡和一本合起的开支记录。',
    focalPoint: '52% 25%',
  },
  blindHighSchool: {
    file: 'blindHighSchool',
    alt: '一名读完初中的学生坐在教室里，桌前放着准备升学的资料。',
    focalPoint: '48% 25%',
  },
  examAccess: {
    file: 'examAccess',
    alt: '高考前，学生坐在桌前，手边是复习卷和一份待查看的材料。',
    focalPoint: '52% 25%',
  },
  askInterpreter: {
    file: 'askInterpreter',
    alt: '一名新生拿着课程资料，等在学校办公室门外。',
    focalPoint: '48% 25%',
  },
  readHandout: {
    file: 'readHandout',
    alt: '一名学生坐在宿舍电脑前，桌上还放着本子和笔。',
    focalPoint: '50% 25%',
    cover: {
      file: 'readHandout-cover',
      alt: '耳机、图表课件与显示声波的播放器放在一起。',
      focalPoint: 'center',
    },
  },
  teachAfterStudyingInFudan: {
    file: 'teachAfterStudyingInFudan',
    alt: '两位老师在教室里迎候新生，四个孩子已经坐到课桌边。',
    focalPoint: '46% 25%',
  },
  assignInterpreter: {
    file: 'assignInterpreter',
    alt: '一名学生坐在大学课堂里，桌上打开了课件和文字转写。',
    focalPoint: '50% 25%',
  },
  askGroup: {
    file: 'askGroup',
    alt: '同学们已围成几组，一名学生在原座位上转身。',
    focalPoint: '50% 25%',
  },
  coverInterpreter: {
    file: 'coverInterpreter',
    alt: '一名学生拿着文件夹，坐在办事大厅的等候座位上。',
    focalPoint: '52% 25%',
  },
  commuteStudy: {
    file: 'commuteStudy',
    alt: '清晨地铁里，一名通勤者戴着耳机，把手机拿在手边。',
    focalPoint: '53% 25%',
  },
  accessibleGradExam: {
    file: 'accessibleGradExam',
    alt: '备考者坐在桌边，手边是盲文练习页和电脑。',
    focalPoint: '48% 25%',
  },
  seekMoreInterpretingSupport: {
    file: 'seekMoreInterpretingSupport',
    alt: '一名学生在宿舍桌前看着选课安排和手边的资助资料。',
    focalPoint: '46% 25%',
  },
  listenToResearchPapers: {
    file: 'listenToResearchPapers',
    alt: '学生坐在电脑前，耳机还放在待处理的文献旁。',
    focalPoint: '48% 25%',
  },
  applyForDoctorateAfterPractice: {
    file: 'applyForDoctorateAfterPractice',
    alt: '一名做过助盲培训的成年人坐在电脑前，手边是准备提交的申请材料。',
    focalPoint: '47% 25%',
  },
  navigateCampusAfterDoctoralAdmission: {
    file: 'navigateCampusAfterDoctoralAdmission',
    alt: '一名新生拿着折叠盲杖，停在宿舍楼外的步道岔口。',
    focalPoint: '42% 25%',
  },
  acceptDoctoralRoommate: {
    file: 'acceptDoctoralRoommate',
    alt: '两名新生在宿舍的书桌边交谈，两边各有床铺。',
    focalPoint: '49% 25%',
  },
  filmScreenReaderWithRoommate: {
    file: 'filmScreenReaderWithRoommate',
    alt: '一名新生拿着手机，室友坐在近处，拍摄还未开始。',
    focalPoint: '51% 25%',
  },
  homeRadio: {
    file: 'homeRadio',
    alt: '一名孕妇坐在家中，桌上放着旧收音机和几节用过的电池。',
    focalPoint: '50% 25%',
  },
  playOutside: {
    file: 'playOutside',
    alt: '母亲和孩子站在门边，屋里的书还摊在矮桌上。',
    focalPoint: '50% 25%',
  },
  textbook: {
    file: 'textbook',
    alt: '一年级孩子在桌上翻着黑白复印课本，家长从旁俯身看。',
    focalPoint: '50% 25%',
  },
  artSchool: {
    file: 'artSchool',
    alt: '小学毕业的孩子在桌前摆着画稿，母亲坐在近旁看。',
    focalPoint: '50% 25%',
  },
  schoolTrack: {
    file: 'schoolTrack',
    alt: '体验过中职课程的学生坐在教室里，桌前摊着两本不同的学习资料。',
    focalPoint: '50% 25%',
  },
  migrantSchool: {
    file: 'migrantSchool',
    alt: '一名初中生和家长坐在桌边，面前放着几份供比较的学校资料。',
    focalPoint: '50% 25%',
  },
  nearHighSchool: {
    file: 'nearHighSchool',
    alt: '一家人坐在桌边谈选高中，桌上摊开学校介绍。',
    focalPoint: '50% 25%',
  },
  artRide: {
    file: 'artRide',
    alt: '母亲和女孩站在院门边，电动三轮车已经停好，准备出发。',
    focalPoint: '48% 25%',
  },
  earlyExam: {
    file: 'earlyExam',
    alt: '一名高中生摊开练习册，母亲坐在旁边听她说话。',
    focalPoint: '50% 25%',
  },
  highSchoolAfterExam: {
    file: 'highSchoolAfterExam',
    alt: '一名学生和家长看着桌上的成绩资料，正在商量接下来去哪读。',
    focalPoint: '50% 25%',
    cover: {
      file: 'highSchoolAfterExam-cover',
      alt: '学校大门外放着书包，门内能看见跑道。',
      focalPoint: 'center',
    },
  },
  collegeTime: {
    file: 'collegeTime',
    alt: '一名新生停在校园公告栏前，旁边是傍晚的宿舍楼。',
    focalPoint: '51% 25%',
  },
  clubRole: {
    file: 'clubRole',
    alt: '两名学生在校园小路上停下交谈，近处是社团活动用过的文件袋。',
    focalPoint: '49% 25%',
  },
  retakeClasses: {
    file: 'retakeClasses',
    alt: '一名学生在书桌前看着两份时间表，手边堆着这学期要用的书。',
    focalPoint: '49% 25%',
  },
  retakeMorning: {
    file: 'retakeMorning',
    alt: '清晨，一名学生在教室里把课本放到桌边。',
    focalPoint: '50% 25%',
  },
  coordinateClashingRetakes: {
    file: 'coordinateClashingRetakes',
    alt: '学生并排摊开两份课程表，手指停在两张表的同一时段。',
    focalPoint: '48% 25%',
  },
  planAfterSchoolRetakes: {
    file: 'planAfterSchoolRetakes',
    alt: '一名学生坐在教室里，桌前放着重修资料和一份待整理的简历。',
    focalPoint: '51% 25%',
  },
  raiseGraduateExamTarget: {
    file: 'raiseGraduateExamTarget',
    alt: '复习了一段时间的学生坐在桌前，面前摊着做过的练习和选校资料。',
    focalPoint: '50% 25%',
  },
  attendInstituteInterviews: {
    file: 'attendInstituteInterviews',
    alt: '一名考生在研究所走廊里等候，腿上放着自己的资料夹。',
    focalPoint: '46% 25%',
  },
  considerProductRoleAtHiringFair: {
    file: 'considerProductRoleAtHiringFair',
    alt: '求职者在校园招聘会边上的座位翻看岗位资料。',
    focalPoint: '51% 25%',
  },
  signProductRoleAfterInterview: {
    file: 'signProductRoleAfterInterview',
    alt: '求职者坐在面试室外，手边是准备讲述的项目材料。',
    focalPoint: '49% 25%',
  },
  takeOpticsRetakeExams: {
    file: 'takeOpticsRetakeExams',
    alt: '考生在教室门外翻看资料，手边放着笔。',
    focalPoint: '49% 25%',
  },
  recordOpticsRetakeExperience: {
    file: 'recordOpticsRetakeExperience',
    alt: '考完后，一名学生在桌边翻看旧作业，电脑还没写成经验帖。',
    focalPoint: '50% 25%',
  },
  sitCalculusFinalAfterMissedQuiz: {
    file: 'sitCalculusFinalAfterMissedQuiz',
    alt: '期末考试前，学生坐在教室里，面前放着还没翻开的试卷。',
    focalPoint: '48% 25%',
  },
  chooseStudyAfterRetakes: {
    file: 'chooseStudyAfterRetakes',
    alt: '一名学生在桌前比较实习资料和研究生报考资料。',
    focalPoint: '49% 25%',
  },
  jobAfterRetakeExam: {
    file: 'jobAfterRetakeExam',
    alt: '一名快毕业的学生在电脑前查看资料，桌上还放着考研书。',
    focalPoint: '52% 25%',
  },
  weighOffersAfterRetakeExam: {
    file: 'weighOffersAfterRetakeExam',
    alt: '毕业生坐在桌前，手里摊着三份待比较的录用资料。',
    focalPoint: '49% 25%',
  },
  applyLoan: {
    file: 'applyLoan',
    alt: '一名学生拿着录取通知材料，在镇信用社的柜台前等候。',
    focalPoint: '42% 25%',
  },
  newYearShift: {
    file: 'newYearShift',
    alt: '除夕晚上，留校打工的大学生在校园楼里的工作台边忙着。',
    focalPoint: '50% 25%',
  },
  selfTuition: {
    file: 'selfTuition',
    alt: '一名学生在寝室桌前看学费材料，手边放着记下的兼职收入。',
    focalPoint: '50% 25%',
  },
  canteenJob: {
    file: 'canteenJob',
    alt: '一名学生拿着账本，站在尚未开饭的食堂窗口附近。',
    focalPoint: '50% 25%',
  },
  weekendFlyers: {
    file: 'weekendFlyers',
    alt: '一名学生停在校园长椅旁，看着周末发传单的兼职资料。',
    focalPoint: '50% 25%',
  },
  campusOrders: {
    file: 'campusOrders',
    alt: '一名学生坐在宿舍电脑前，对着演示稿和表格样例准备写帖子。',
    focalPoint: '50% 25%',
    ending: {
      file: 'campusOrders-ending',
      alt: '从学生的视角看宿舍书桌，手停在电脑触控板旁，屏幕上有帖子和表格，手边摊着一本笔记。',
      focalPoint: '50% 37%',
    },
  },
  prepareForGraduateExamOnOneTry: {
    file: 'prepareForGraduateExamOnOneTry',
    alt: '一名学生在宿舍书桌前翻开考研书，旁边仍放着接小单用的电脑。',
    focalPoint: '50% 25%',
  },
  sendGraduateAwardHome: {
    file: 'sendGraduateAwardHome',
    alt: '一名研究生坐在桌前，拿着奖金材料，手边放着手机和一本合起的本子。',
    focalPoint: '50% 25%',
  },
  signPublisher: {
    file: 'signPublisher',
    alt: '一名独立开发者坐在桌前查看待签文件，电脑放在一旁。',
    focalPoint: '47% 25%',
    cover: {
      file: 'signPublisher-cover',
      alt: '显示器上亮着青色的像素游戏画面，键盘旁放着待签文件。',
      focalPoint: 'center 40%',
    },
  },
  releaseSeveredSteel: {
    file: 'releaseSeveredSteel',
    alt: '转为全职的开发者坐在桌前，键盘旁是准备发售的工作记录。',
    focalPoint: '49% 25%',
  },
  reusePrototypeForEchoPointNova: {
    file: 'reusePrototypeForEchoPointNova',
    alt: '一名开发者坐在桌前，面前摆着表现原型地形的纸块和几张待办纸。',
    focalPoint: '50% 25%',
  },
  launchGame: {
    file: 'launchGame',
    alt: '临近发售，小团队坐在桌边核对发布安排，电脑和纸质清单都放在手边。',
    focalPoint: '48% 25%',
  },
  learnGame: {
    file: 'learnGame',
    alt: '下班后，业余开发者坐到桌前，电脑旁摆着手机和一本入门资料。',
    focalPoint: '47% 25%',
  },
  switchToUnityAfterDelisting: {
    file: 'switchToUnityAfterDelisting',
    alt: '一名开发者在桌前对照旧手机和新的学习资料。',
    focalPoint: '50% 25%',
  },
  portGame: {
    file: 'portGame',
    alt: '开发者坐在桌边，手机和一台电脑放在一起，面前是几张准备讨论的草图。',
    focalPoint: '49% 25%',
  },
  waitRelist: {
    file: 'waitRelist',
    alt: '旧作下架后，开发者坐在桌前，手边并排放着旧作记录和新作的本子。',
    focalPoint: '39% 25%',
  },
  relistGame: {
    file: 'relistGame',
    alt: '一名开发者停下手里的工作，看着手机上刚收到的回复。',
    focalPoint: '50% 25%',
  },
  launchOutage: {
    file: 'launchOutage',
    alt: '暴雪夜里，开发者坐在没有开灯的屋内，电脑已经熄屏。',
    focalPoint: '54% 25%',
  },
  patchAfterEastshadeLaunch: {
    file: 'patchAfterEastshadeLaunch',
    alt: '恢复供电后，开发者在桌前比较两份测试记录，准备修正字体问题。',
    focalPoint: '50% 25%',
  },
  launchUpdate: {
    file: 'launchUpdate',
    alt: '首作发布后，小团队坐在桌边查看需要接手的更新事项。',
    focalPoint: '38% 25%',
  },
  publishNextGameAlone: {
    file: 'publishNextGameAlone',
    alt: '一名开发者坐在电脑前，把两份发行准备资料摊在桌上。',
    focalPoint: '50% 25%',
  },
  maintainGameAfterSale: {
    file: 'maintainGameAfterSale',
    alt: '下班后，开发者在家里打开新作的维护本，旧作资料也在手边。',
    focalPoint: '50% 25%',
  },
  leave: {
    file: 'leave',
    alt: '一名上班族下班后坐在家中书桌前，手边放着自己的项目笔记。',
    focalPoint: '50% 25%',
  },
  tryModel: {
    file: 'tryModel',
    alt: '一名学员站在培训教室外，手里拿着笔记和出行资料。',
    focalPoint: '50% 25%',
  },
  startBrand: {
    file: 'startBrand',
    alt: '一名年轻母亲坐在家中桌边，放着面料小样和孩子的杯子。',
    focalPoint: '50% 25%',
  },
  runway: {
    file: 'runway',
    alt: '一名创作者在家中的小桌前看着房租账本和未写完的稿纸。',
    focalPoint: '50% 25%',
  },
  publish: {
    file: 'publish',
    alt: '一名开发者看着手机和电脑，桌上摊开了新平台的准备资料。',
    focalPoint: '50% 25%',
  },
  twoHomes: {
    file: 'twoHomes',
    alt: '一名住户在深圳租住的小房间里，手里拿着两份住房开支资料。',
    focalPoint: '50% 25%',
  },
  home: {
    file: 'home',
    alt: '一名下班后回到北京出租屋的男子坐在床边，手机放在手边。',
    focalPoint: '45% 25%',
  },
  tryDailyFromZhangjiakou: {
    file: 'tryDailyFromZhangjiakou',
    alt: '一名男子和家人坐到桌边，正准备商量是否试一周每天往返。',
    focalPoint: '50% 25%',
  },
  settle: {
    file: 'settle',
    alt: '家人坐在桌边商量住处，旁边放着孩子的书和未填写的住房资料。',
    focalPoint: '51% 25%',
  },
  addFamilyTripsAfterMove: {
    file: 'addFamilyTripsAfterMove',
    alt: '父亲和孩子在家里看着日历，桌面留着一张示意出行路线的纸。',
    focalPoint: '51% 25%',
  },
  weekly: {
    file: 'weekly',
    alt: '周末，一名男子坐在家里看返程资料，近处放着回程用的旅行包。',
    focalPoint: '49% 25%',
  },
  moveReturnToMonday: {
    file: 'moveReturnToMonday',
    alt: '周日，男子还在家中，一只小旅行包留在座椅旁。',
    focalPoint: '49% 25%',
  },
  daily: {
    file: 'daily',
    alt: '清晨，一对伴侣在车站入口旁停下，肩上带着各自的通勤包。',
    focalPoint: '48% 25%',
  },
  buyCarAfterPublicTransit: {
    file: 'buyCarAfterPublicTransit',
    alt: '两个人把换乘路线资料放在桌上，正在商量以后同行的一段。',
    focalPoint: '44% 25%',
  },
  weather: {
    file: 'weather',
    alt: '一名旅客在候车大厅看手机，窗外的寒冷天气让出行受阻。',
    focalPoint: '50% 25%',
  },
  rail: {
    file: 'rail',
    alt: '通勤者在车站门口停下，手里拿着待重新核对的时刻资料。',
    focalPoint: '45% 25%',
    cover: {
      file: 'rail-cover',
      alt: '暮色中，一列城际列车停在站台旁，乘客带着包等车。',
      focalPoint: 'center',
    },
  },
  pickup: {
    file: 'pickup',
    alt: '下班后的通勤者站在地铁口外，手里拿着手机，路边有可停车的区域。',
    focalPoint: '44% 25%',
  },
  workFromHomeAfterTyphoon: {
    file: 'workFromHomeAfterTyphoon',
    alt: '台风天，住户坐在窗边桌前，电脑还未打开，窗外下着雨。',
    focalPoint: '45% 25%',
  },
  visits: {
    file: 'visits',
    alt: '下班后，一名男子在北京的工作桌前查看周末出行资料，手机仍放在旁边。',
    focalPoint: '45% 25%',
  },
  distance: {
    file: 'distance',
    alt: '父亲和孩子坐在家里，面前是一张出行示意图，手机还没有拿起来。',
    focalPoint: '50% 25%',
  },
  work: {
    file: 'work',
    alt: '一名通勤者站在办公室外，手里抱着一份岗位资料。',
    focalPoint: '43% 25%',
  },
  waitForFridayRide: {
    file: 'waitForFridayRide',
    alt: '周五傍晚，一名下班的女子站在办公楼门口，望着尚未有车停靠的路边。',
    focalPoint: '47% 25%',
  },
  buyCommuteCar: {
    file: 'buyCommuteCar',
    alt: '一对伴侣在出租屋里比较开车路线和家里的开支记录。',
    focalPoint: '45% 25%',
  },
  negotiateCommute: {
    file: 'negotiateCommute',
    alt: '面试前，一名求职者在桌前对照地图，手边留着一张通勤开支草稿。',
    focalPoint: '47% 25%',
  },
  delayCommuteMove: {
    file: 'delayCommuteMove',
    alt: '一名刚换工作的住户坐在原来的住处，望着桌上的租房和通勤资料。',
    focalPoint: '48% 25%',
  },
  moveCloserToWork: {
    file: 'moveCloserToWork',
    alt: '下班后，一名住户坐在出租屋的桌边，通勤包放在手边。',
    focalPoint: '51% 25%',
  },
  moveOutForRent: {
    file: 'moveOutForRent',
    alt: '两位住户在旧租房里看着下一处住处的资料，另一张纸摆着通勤路线。',
    focalPoint: '48% 25%',
  },
  commuteKeepOrMove: {
    file: 'commuteKeepOrMove',
    alt: '住在合租房的一名上班族坐在门边，手里是准备重新查看的通勤资料。',
    focalPoint: '45% 25%',
  },
  moveAgainWithNewJob: {
    file: 'moveAgainWithNewJob',
    alt: '换工作后，住户在新岗位资料旁摆开几份看房材料。',
    focalPoint: '51% 25%',
  },
  commuteAfterJobChange: {
    file: 'commuteAfterJobChange',
    alt: '一名上班族在租屋里看着手边两份路线资料，准备重算上班路。',
    focalPoint: '49% 25%',
  },
  rebuildEastCommute: {
    file: 'rebuildEastCommute',
    alt: '清晨，通勤者站在路边的单车旁，还没骑车去接地铁。',
    focalPoint: '47% 25%',
  },
  shareSongjiangCar: {
    file: 'shareSongjiangCar',
    alt: '一对伴侣走到楼下，身旁停着一辆车，街道通向远处的站口。',
    focalPoint: '48% 25%',
  },
  takeNextJobNearJingan: {
    file: 'takeNextJobNearJingan',
    alt: '住在松江的求职者在家里看新岗位的资料，手边有旧的通勤路线笔记。',
    focalPoint: '48% 25%',
  },
  buyInSongjiangAndReturnOnWeekends: {
    file: 'buyInSongjiangAndReturnOnWeekends',
    alt: '两位家长在租屋里比较住处和孩子上学的安排，桌上摊着户型资料。',
    focalPoint: '49% 25%',
  },
  liveWithSpouseInJinshan: {
    file: 'liveWithSpouseInJinshan',
    alt: '两位伴侣站在金山的家门口，准备商量以后每天从哪里去上班。',
    focalPoint: '49% 25%',
  },
  rerouteAfterSijingClosure: {
    file: 'rerouteAfterSijingClosure',
    alt: '冰冷的早晨，一名通勤者在家中看手机，车钥匙还放在桌上。',
    focalPoint: '50% 25%',
  },
  boardLineTwoAtXujing: {
    file: 'boardLineTwoAtXujing',
    alt: '一名通勤者拎着包，停在地铁入口的台阶前。',
    focalPoint: '50% 25%',
  },
  driveAfterDongjingWait: {
    file: 'driveAfterDongjingWait',
    alt: '一名通勤者站在家门口，手里拿着手机和车钥匙。',
    focalPoint: '50% 25%',
  },
  walkFromCloserRoom: {
    file: 'walkFromCloserRoom',
    alt: '下班时，一名上班族站在公司外的人行道旁，公交站在前方。',
    focalPoint: '50% 25%',
  },
  findHomeForBoth: {
    file: 'findHomeForBoth',
    alt: '两个人在现住处看一张平面图，手边还有各自的通勤包。',
    focalPoint: '50% 25%',
  },
  busAfterFootPain: {
    file: 'busAfterFootPain',
    alt: '一名通勤者站在社区路口的候车处，望向熟悉的步行路线。',
    focalPoint: '50% 25%',
  },
  getPickedUpAfterOvertime: {
    file: 'getPickedUpAfterOvertime',
    alt: '加班到夜里，一名上班族在楼下等伴侣过来，手机拿在手中。',
    focalPoint: '50% 25%',
  },
  family: {
    file: 'family',
    alt: '一名家人坐在桌边，面前放着联系家人用的手机和孩子的书。',
    focalPoint: '50% 25%',
  },
  studyLanguageWhileCaring: {
    file: 'studyLanguageWhileCaring',
    alt: '照护结束后的晚上，一名家人在家中翻语言资料，旁边放着电脑。',
    focalPoint: '50% 25%',
  },
  payInternRent: {
    file: 'payInternRent',
    alt: '一名实习生坐在临时住处的小桌前，看着手边的短租材料。',
    focalPoint: '50% 25%',
  },
  rentAfterHotelInternship: {
    file: 'rentAfterHotelInternship',
    alt: '江江和同住的人站在两居室门边，准备看看房间。',
    focalPoint: '35% 25%',
  },
  backAfterIntern: {
    file: 'backAfterIntern',
    alt: '实习快结束时，一名女子坐在杭州短租的小房间里，手边是电脑和旅行包。',
    focalPoint: '47% 25%',
  },
  dontTellGrandma: {
    file: 'dontTellGrandma',
    alt: '年轻人站在乡镇家门口，屋里的长辈仍坐在窗边。',
    focalPoint: '50% 25%',
  },
  hometownBus: {
    file: 'hometownBus',
    alt: '一名通勤者在家乡的候车处，看着路上远处的公交车。',
    focalPoint: '44% 25%',
  },
  quitAfterTenYears: {
    file: 'quitAfterTenYears',
    alt: '一名老师坐在幼儿园收拾过的教室里，桌前放着自己的工作本。',
    focalPoint: '50% 25%',
  },
  saveBeforeLeaving: {
    file: 'saveBeforeLeaving',
    alt: '一名还在上班的人回到家，摊开住房资料和存钱用的账本。',
    focalPoint: '50% 25%',
  },
  searchAfterQuitting: {
    file: 'searchAfterQuitting',
    alt: '离职后，一名求职者坐在桌前，笔记本电脑旁放着旧简历。',
    focalPoint: '58% 25%',
  },
  acceptQuickOffer: {
    file: 'acceptQuickOffer',
    alt: '一名求职者坐在桌前看录用资料，手机还放在一旁。',
    focalPoint: '50% 25%',
  },
  searchWhileEmployed: {
    file: 'searchWhileEmployed',
    alt: '下班后，一名求职者坐在桌前，工牌旁放着待整理的简历。',
    focalPoint: '50% 25%',
  },
  leaveOrSearch: {
    file: 'leaveOrSearch',
    alt: '一名上班族坐在下班后的工位上，手边放着自己的求职资料。',
    focalPoint: '50% 25%',
    cover: {
      file: 'leaveOrSearch-cover',
      alt: '面试等候区里，一只文件夹出现在一排空椅旁。',
      focalPoint: 'center',
    },
  },
  budgetAfterFirstQuit: {
    file: 'budgetAfterFirstQuit',
    alt: '离职后，一名住户在家中摊开账本和准备排日程用的纸。',
    focalPoint: '50% 25%',
  },
  organizeInWorkSearch: {
    file: 'organizeInWorkSearch',
    alt: '仍在上班的求职者在家中整理简历，桌上有分开放的几份材料。',
    focalPoint: '50% 25%',
  },
  takeNewJobOffer: {
    file: 'takeNewJobOffer',
    alt: '一名在职求职者坐在桌前，对照手中的两份录用资料。',
    focalPoint: '50% 25%',
  },
  lookForWorkInShanghai: {
    file: 'lookForWorkInShanghai',
    alt: '离开原工作后，一名求职者在家中把简历和出行资料放到一起。',
    focalPoint: '48% 25%',
  },
  interviewWeekForShanghai: {
    file: 'interviewWeekForShanghai',
    alt: '求职者坐在临时住处的桌前，正在核对一周面试的时间。',
    focalPoint: '50% 25%',
  },
  growIntoFoodPlanning: {
    file: 'growIntoFoodPlanning',
    alt: '一名做美食内容的人在桌边看稿纸，旁边放着几张菜品资料。',
    focalPoint: '48% 25%',
  },
  takeMediaRoleInHuizhou: {
    file: 'takeMediaRoleInHuizhou',
    alt: '一名求职者拿着资料，在惠州一处商业楼内等候。',
    focalPoint: '46% 25%',
  },
  returnToLocalNewsroom: {
    file: 'returnToLocalNewsroom',
    alt: '一名返乡求职者站在编辑部的门外，手里拿着做内容时积累的材料。',
    focalPoint: '44% 25%',
  },
  writePromotionForLocalRestaurant: {
    file: 'writePromotionForLocalRestaurant',
    alt: '一家菜馆准备重新营业，店主和编辑在桌边看着待推广的菜单资料。',
    focalPoint: '27% 25%',
  },
  widenFreelanceJobSearch: {
    file: 'widenFreelanceJobSearch',
    alt: '一名自由撰稿者坐在电脑前，稿纸和求职资料一起放在桌上。',
    focalPoint: '53% 25%',
  },
  startWorkAfterOffer: {
    file: 'startWorkAfterOffer',
    alt: '新员工坐在培训桌前，旁边摆着分到手的资料。',
    focalPoint: '50% 25%',
  },
  restartSearchAfterStaying: {
    file: 'restartSearchAfterStaying',
    alt: '仍在旧岗位的上班族坐在桌前，手边是准备重改的简历和旧录用资料。',
    focalPoint: '50% 25%',
  },
  learnNewJobFromRecords: {
    file: 'learnNewJobFromRecords',
    alt: '换岗位后，一名员工在电脑前打开学习本，准备查阅团队旧记录。',
    focalPoint: '50% 25%',
  },
  searchAfterShanghaiLayoff: {
    file: 'searchAfterShanghaiLayoff',
    alt: '一名员工坐在上海的工作桌边，手边放着简历草稿。',
    focalPoint: '44% 25%',
  },
  askPeersAfterMentorLeaves: {
    file: 'askPeersAfterMentorLeaves',
    alt: '一名开发者坐在工位上，电脑旁摊开记问题用的笔记本。',
    focalPoint: '46% 25%',
  },
  takeRenewedAuditOffer: {
    file: 'takeRenewedAuditOffer',
    alt: '一名事务所员工在办公桌边，手边放着另一家事务所的录用资料。',
    focalPoint: '50% 25%',
  },
  rentRoom: {
    file: 'rentRoom',
    alt: '待租的卧室门开着，一名看房的人站在门边，手里夹着几份租房资料。',
    focalPoint: '46% 25%',
  },
  stayInSharedRoom: {
    file: 'stayInSharedRoom',
    alt: '合住的主卧里，一张床上放着两套被褥，中间留着长条玩偶。',
    focalPoint: '50% 25%',
  },
  answerLandlordsMessage: {
    file: 'answerLandlordsMessage',
    alt: '一名租住者在出差返程途中拿着手机，还没回房东的语音。',
    focalPoint: '50% 25%',
  },
  reportLateNightBanging: {
    file: 'reportLateNightBanging',
    alt: '深夜，住户坐在室内望向关着的门，手边放着录音笔。',
    focalPoint: '66% 25%',
  },
  rentAgainAfterLandlordSells: {
    file: 'rentAgainAfterLandlordSells',
    alt: '看房者站在隔出的房间里，阳光照到窗边和较宽的桌面。',
    focalPoint: '50% 25%',
  },
  moveWithRoommateForSafety: {
    file: 'moveWithRoommateForSafety',
    alt: '两名看房的人来到一套两居室的门边，正打量里面尚未入住的空间。',
    focalPoint: '30% 25%',
  },
  subletBeforeYunnan: {
    file: 'subletBeforeYunnan',
    alt: '住户坐在两居室的客厅里，出差包和准备转租的资料放在一旁。',
    focalPoint: '50% 25%',
  },
  rentDirectAfterSickLeave: {
    file: 'rentDirectAfterSickLeave',
    alt: '一名看房者站在空次卧的窗边，窗外有一半视野被对面墙遮住。',
    focalPoint: '54% 25%',
  },
  collegeChange: {
    file: 'collegeChange',
    alt: '一名大学生坐在宿舍窗边，手里拿着手机，桌上放着课程资料。',
    focalPoint: '40% 25%',
  },
  delayCourse: {
    file: 'delayCourse',
    alt: '选课时，一名大学生在书桌前对照课程资料和纸面计划。',
    focalPoint: '50% 25%',
  },
  askAboutDiscontinuedCourse: {
    file: 'askAboutDiscontinuedCourse',
    alt: '一名大学生拿着课程资料等在教务办公室外。',
    focalPoint: '46% 25%',
  },
  stayAfterTransfer: {
    file: 'stayAfterTransfer',
    alt: '一名大学生坐在空教室的桌前，摊开必修化学教材。',
    focalPoint: '48% 25%',
  },
  retakeAfterTransfer: {
    file: 'retakeAfterTransfer',
    alt: '一家人在桌边翻看学校资料，准备商量要不要退学复读。',
    focalPoint: '48% 25%',
  },
  reviewBiology: {
    file: 'reviewBiology',
    alt: '复读时，一名学生一边翻看生物教辅，一边在笔记本上抄写。',
    focalPoint: '48% 25%',
  },
  prepareRetakes: {
    file: 'prepareRetakes',
    alt: '一名大学生在宿舍桌前翻开室友借出的复习资料。',
    focalPoint: '50% 25%',
  },
  explainRetake: {
    file: 'explainRetake',
    alt: '一名学生带着笔记坐到老师对面，准备说明机试时的解题思路。',
    focalPoint: '45% 25%',
  },
  handInPhysicsWork: {
    file: 'handInPhysicsWork',
    alt: '期末前，一名重修物理的学生带着作业来到老师办公室门外。',
    focalPoint: '50% 25%',
  },
  askForPhysicsPaper: {
    file: 'askForPhysicsPaper',
    alt: '暑假，一名学生独自来到物理学院的走廊，想再找老师问问试卷。',
    focalPoint: '47% 25%',
  },
  sitLinearAlgebraExams: {
    file: 'sitLinearAlgebraExams',
    alt: '一名线性代数重修考生坐在考场里，笔和空白草稿纸放在桌面。',
    focalPoint: '50% 25%',
  },
  undercut: {
    file: 'undercut',
    alt: '夏天，一名学生坐在理发椅上，把长发提起来看镜中的样子。',
    focalPoint: '76% 25%',
  },
  courseRefund: {
    file: 'courseRefund',
    alt: '一名学员把课程和分期材料放在桌上，正准备联系机构。',
    focalPoint: '50% 25%',
    cover: {
      file: 'courseRefund-cover',
      alt: '课程材料和多张分期付款单斜放在一起。',
      focalPoint: 'center',
    },
  },
  acceptAgencyJobAfterChildcare: {
    file: 'acceptAgencyJobAfterChildcare',
    alt: '重新求职的家长坐在桌前，手边是录用资料和孩子的画。',
    focalPoint: '50% 25%',
  },
  dividePayForDebt: {
    file: 'dividePayForDebt',
    alt: '一名住户坐在桌前，把生活费和还款资料分开放。',
    focalPoint: '50% 25%',
  },
  closeSpendingAccounts: {
    file: 'closeSpendingAccounts',
    alt: '一名持卡人把常用的信用卡放在账本旁，正准备处理账户。',
    focalPoint: '50% 25%',
  },
  leaveDiscountedBagInFavorites: {
    file: 'leaveDiscountedBagInFavorites',
    alt: '一名住户坐在桌前，看着手机里的二手包照片，账本放在旁边。',
    focalPoint: '55% 25%',
  },
  quitForChild: {
    file: 'quitForChild',
    alt: '孩子出院回家后，一名家长坐在婴儿床旁，正在考虑白天谁来照看。',
    focalPoint: '43% 25%',
  },
  returnAfterCare: {
    file: 'returnAfterCare',
    alt: '一名在家带娃的家长看着手机，手边是家用账本和孩子的玩具。',
    focalPoint: '48% 25%',
  },
  hireAfterReturn: {
    file: 'hireAfterReturn',
    alt: '两位已返岗的家长坐在桌边，一起查看工作日的照护安排。',
    focalPoint: '34% 25%',
  },
  takeDaycarePlace: {
    file: 'takeDaycarePlace',
    alt: '家长站在附近托班的门边，准备问园长空出的位置。',
    focalPoint: '43% 25%',
  },
  splitDaycareDropoffAndPickup: {
    file: 'splitDaycareDropoffAndPickup',
    alt: '傍晚，一名下班的家长带着工作包来到托班门口。',
    focalPoint: '45% 25%',
  },
  sendChildToHalfDayCare: {
    file: 'sendChildToHalfDayCare',
    alt: '一名家长牵着孩子在托班门口停下，孩子背着小包。',
    focalPoint: '50% 25%',
  },
  settleNewNurseryAtDoor: {
    file: 'settleNewNurseryAtDoor',
    alt: '刚到托班门口，家长蹲在孩子身边，老师等在门内。',
    focalPoint: '44% 25%',
  },
  askTeacherAfterNurseryPickup: {
    file: 'askTeacherAfterNurseryPickup',
    alt: '放学时，一位家长牵着孩子在教室门边等老师。',
    focalPoint: '39% 25%',
  },
  takeChildHomeForNurseryNap: {
    file: 'takeChildHomeForNurseryNap',
    alt: '午饭过后，家长蹲在孩子身边收拾小包，准备带孩子回家。',
    focalPoint: '46% 25%',
  },
  grandparentsFirst: {
    file: 'grandparentsFirst',
    alt: '产假快结束时，一家人在家里围着婴儿推车商量下一步。',
    focalPoint: '50% 25%',
  },
  rentForThree: {
    file: 'rentForThree',
    alt: '一名家长站在出租房里，打量能否住下三代人。',
    focalPoint: '43% 25%',
  },
  sendBackAfterRent: {
    file: 'sendBackAfterRent',
    alt: '三代家人在出租屋里商量照护，桌边放着生活开支资料。',
    focalPoint: '43% 25%',
  },
  separateChildcare: {
    file: 'separateChildcare',
    alt: '一家人坐在客厅里商量双胞胎的日常照料，桌边放着两只儿童杯。',
    focalPoint: '44% 25%',
  },
  leaveSharedCare: {
    file: 'leaveSharedCare',
    alt: '一名家长和伴侣坐在桌边，没收好的旅行包还在一旁。',
    focalPoint: '47% 25%',
  },
  returnSharedCare: {
    file: 'returnSharedCare',
    alt: '一名母亲坐在暂住处，手边放着手机和孩子的画，考虑回家的安排。',
    focalPoint: '50% 25%',
  },
  replaceCitySitter: {
    file: 'replaceCitySitter',
    alt: '在住宅楼旁，一名家长蹲在孩子身边，旁边是日托入口。',
    focalPoint: '46% 25%',
  },
  changeLocalNursery: {
    file: 'changeLocalNursery',
    alt: '一名家长站在小区底商的托育中心窗边，身后能看到教室。',
    focalPoint: '47% 25%',
  },
  tryOfficeNursery: {
    file: 'tryOfficeNursery',
    alt: '一名上班的家长带着通勤包，来到写字楼里的托班入口。',
    focalPoint: '42% 25%',
  },
  respondToDaycareRefundTerms: {
    file: 'respondToDaycareRefundTerms',
    alt: '一名家长在托班前台拿着退费材料，面前放着待看的纸。',
    focalPoint: '45% 25%',
  },
  describeSignedDaycareTerms: {
    file: 'describeSignedDaycareTerms',
    alt: '一名家长与记者相对而坐，桌上有记录退费经过用的笔记本。',
    focalPoint: '42% 25%',
  },
  settleNurseryRefundThroughMediation: {
    file: 'settleNurseryRefundThroughMediation',
    alt: '一名家长坐在电脑前，桌上放着线上调解用的材料。',
    focalPoint: '46% 25%',
  },
  grandparentChangesCity: {
    file: 'grandparentChangesCity',
    alt: '外婆在客厅里抱着孩子，两代大人正商量往后的照护地点。',
    focalPoint: '43% 25%',
  },
  interviewAfterChildcare: {
    file: 'interviewAfterChildcare',
    alt: '一名家长在桌前打开电脑准备面试，家人坐在后面陪孩子看书。',
    focalPoint: '50% 25%',
  },
  fatherCare: {
    file: 'fatherCare',
    alt: '一名家属坐在家中，父亲在旁边休息，桌上放着记开支的本子。',
    focalPoint: '31% 25%',
  },
  neighborCare: {
    file: 'neighborCare',
    alt: '出门上班前，一名女子在门边和邻居说话，屋里放着父亲的助行器。',
    focalPoint: '56% 25%',
  },
  elderDay: {
    file: 'elderDay',
    alt: '家属和长辈在社区日间照料点入口停下，门内有供人休息的座位。',
    focalPoint: '50% 25%',
  },
  hireAide: {
    file: 'hireAide',
    alt: '一名家属在家中看着手机，父亲坐在后面，旁边停着轮椅。',
    focalPoint: '45% 25%',
  },
  quitForCare: {
    file: 'quitForCare',
    alt: '一对伴侣在家里坐下来商量工作安排，旁边是照护记录。',
    focalPoint: '44% 25%',
  },
  noonJob: {
    file: 'noonJob',
    alt: '午间，一名照护者在厨房里查看时间，台面上摆着蔬菜和锅。',
    focalPoint: '49% 25%',
  },
  bringMotherToCity: {
    file: 'bringMotherToCity',
    alt: '一名学生和母亲坐在湖南老家的桌边，学生手里拿着手机，桌上放着论文。',
    focalPoint: '45% 25%',
  },
  jobWithCareTime: {
    file: 'jobWithCareTime',
    alt: '一名快毕业的学生在家里对照求职资料，母亲在旁边看书。',
    focalPoint: '47% 25%',
  },
  acceptRelativeCare: {
    file: 'acceptRelativeCare',
    alt: '回乡过年时，两位家人陪母亲坐在桌边，商量她接下来住哪里。',
    focalPoint: '48% 25%',
  },
  bringMotherAgain: {
    file: 'bringMotherAgain',
    alt: '母女重新商量同住的安排，桌上放着买菜袋和一张备忘纸。',
    focalPoint: '41% 25%',
  },
  siblingsNeedHelp: {
    file: 'siblingsNeedHelp',
    alt: '几位家属围着家中的餐桌，翻看照护时间和社区服务的资料。',
    focalPoint: '46% 25%',
  },
  hireSharedCareAide: {
    file: 'hireSharedCareAide',
    alt: '家属在桌前查看照护服务材料，准备商量接下来的居家照护。',
    focalPoint: '32% 25%',
  },
  moveIntoCareCenter: {
    file: 'moveIntoCareCenter',
    alt: '几名家属站在照护机构的活动室外，查看里面的日常环境。',
    focalPoint: '44% 25%',
  },
  rehabAfterStroke: {
    file: 'rehabAfterStroke',
    alt: '一名家属陪父亲到了康复室，正在等工作人员过来。',
    focalPoint: '45% 25%',
  },
  learnFromCareVisits: {
    file: 'learnFromCareVisits',
    alt: '家属和上门回访的工作人员在桌边坐下，家属摊开了照护笔记。',
    focalPoint: '38% 25%',
  },
  arrangeHomeDoctorVisit: {
    file: 'arrangeHomeDoctorVisit',
    alt: '一名家属坐在母亲的床边，手里拿着准备联系上门医疗团队的手机。',
    focalPoint: '52% 25%',
  },
  visitMotherAtCenter: {
    file: 'visitMotherAtCenter',
    alt: '一名家属来到照护专区的活动桌旁，准备陪母亲玩一会儿。',
    focalPoint: '71% 25%',
  },
  keepNearbyCareVisits: {
    file: 'keepNearbyCareVisits',
    alt: '几名家属坐在照护机构的休息区，商量探望和费用如何分担。',
    focalPoint: '50% 25%',
  },
  visitAfterCloserCareMove: {
    file: 'visitAfterCloserCareMove',
    alt: '刚换到离家较近的照护机构，一名家属来到长辈的房间门口。',
    focalPoint: '79% 25%',
  },
  visitFatherAfterCareIncident: {
    file: 'visitFatherAfterCareIncident',
    alt: '一名家属在父亲房间里坐下，准备和他聊聊照护近况。',
    focalPoint: '33% 25%',
  },
  raiseMealConcernAtCareCenter: {
    file: 'raiseMealConcernAtCareCenter',
    alt: '家属与工作人员在院里的餐桌边交谈，桌上放着餐盘和笔记。',
    focalPoint: '39% 25%',
  },
  askForHomeCareWorker: {
    file: 'askForHomeCareWorker',
    alt: '两位家属在家里看着值班安排，准备继续找能上门照护的人。',
    focalPoint: '62% 25%',
  },
};

export function getSceneArtwork(sceneId: string | null | undefined, ending = false, selection = false): SceneArtwork | null {
  if (!sceneId || !Object.hasOwn(sceneArtwork, sceneId)) return null;
  const artwork = sceneArtwork[sceneId];
  if (selection) return artwork.selection ?? null;
  return (ending && artwork.ending) || artwork;
}

export interface FluidColors {
  bgTop: string;
  bgBottom: string;
  waveA: string;
  waveB: string;
  waveC: string;
  orbA: string;
  orbB: string;
  accent: string;
  particle: string;
}

export interface SceneAtmosphere {
  style: Record<string, string>;
  paths: string[];
  stageLabel: string;
  fluidColors: FluidColors;
  seed: number;
}

interface StagePalette {
  lightTop: string;
  lightMid: string;
  lightBase: string;
  lightGlowA: string;
  lightGlowB: string;
  darkTop: string;
  darkMid: string;
  darkBase: string;
  darkGlowA: string;
  darkGlowB: string;
  line: string;
  fluid: FluidColors;
}

const stagePalettes: Record<string, StagePalette> = {
  '小学': {
    lightTop: '#dceee7',
    lightMid: '#eef2e2',
    lightBase: '#f4efe2',
    lightGlowA: 'rgba(67, 158, 136, 0.28)',
    lightGlowB: 'rgba(227, 174, 96, 0.24)',
    darkTop: '#162925',
    darkMid: '#1d2b24',
    darkBase: '#181e1c',
    darkGlowA: 'rgba(92, 184, 162, 0.24)',
    darkGlowB: 'rgba(219, 165, 92, 0.16)',
    line: '#2a7b6f',
    fluid: {
      bgTop: '#0d1f1d',
      bgBottom: '#15241f',
      waveA: '#1d4d46',
      waveB: '#2b6a5e',
      waveC: '#80643d',
      orbA: '#2a7567',
      orbB: '#9e743f',
      accent: '#7cd4c2',
      particle: '#d7f4ec',
    },
  },
  '中学': {
    lightTop: '#d7e7ee',
    lightMid: '#e8efeb',
    lightBase: '#f0ece4',
    lightGlowA: 'rgba(56, 132, 163, 0.26)',
    lightGlowB: 'rgba(130, 173, 152, 0.24)',
    darkTop: '#14252f',
    darkMid: '#18282b',
    darkBase: '#141b1e',
    darkGlowA: 'rgba(90, 168, 198, 0.24)',
    darkGlowB: 'rgba(116, 176, 155, 0.16)',
    line: '#2a6f87',
    fluid: {
      bgTop: '#0b1922',
      bgBottom: '#132026',
      waveA: '#1a475e',
      waveB: '#28647c',
      waveC: '#346d68',
      orbA: '#286e8a',
      orbB: '#3b8277',
      accent: '#7ec8e0',
      particle: '#d6f0fa',
    },
  },
  '大学与深造': {
    lightTop: '#d3e9e4',
    lightMid: '#e7f0eb',
    lightBase: '#f3ede3',
    lightGlowA: 'rgba(29, 118, 108, 0.28)',
    lightGlowB: 'rgba(196, 138, 72, 0.22)',
    darkTop: '#112726',
    darkMid: '#172928',
    darkBase: '#151c1b',
    darkGlowA: 'rgba(112, 198, 188, 0.24)',
    darkGlowB: 'rgba(214, 158, 92, 0.16)',
    line: '#1d6b64',
    fluid: {
      bgTop: '#0b1c1b',
      bgBottom: '#122220',
      waveA: '#164c47',
      waveB: '#236b64',
      waveC: '#7b5a36',
      orbA: '#1f7068',
      orbB: '#91683a',
      accent: '#76d6c9',
      particle: '#d8f7f2',
    },
  },
  '工作与转向': {
    lightTop: '#dae4ec',
    lightMid: '#e9ecef',
    lightBase: '#f4ece3',
    lightGlowA: 'rgba(62, 112, 146, 0.26)',
    lightGlowB: 'rgba(192, 128, 74, 0.22)',
    darkTop: '#15202b',
    darkMid: '#1a2429',
    darkBase: '#17191c',
    darkGlowA: 'rgba(104, 156, 196, 0.22)',
    darkGlowB: 'rgba(218, 154, 96, 0.18)',
    line: '#3a6885',
    fluid: {
      bgTop: '#0d1721',
      bgBottom: '#161d22',
      waveA: '#1d415c',
      waveB: '#2d5c7a',
      waveC: '#7a5236',
      orbA: '#2a5b7d',
      orbB: '#91603d',
      accent: '#87c1e6',
      particle: '#deeffa',
    },
  },
  '安家与两地生活': {
    lightTop: '#d9e8e3',
    lightMid: '#ebe9df',
    lightBase: '#f5eae0',
    lightGlowA: 'rgba(46, 125, 114, 0.25)',
    lightGlowB: 'rgba(188, 122, 68, 0.24)',
    darkTop: '#152524',
    darkMid: '#1f2622',
    darkBase: '#1b1916',
    darkGlowA: 'rgba(98, 182, 170, 0.22)',
    darkGlowB: 'rgba(216, 148, 86, 0.18)',
    line: '#2e746a',
    fluid: {
      bgTop: '#0d1c1b',
      bgBottom: '#1a1c18',
      waveA: '#1a4c46',
      waveB: '#286960',
      waveC: '#805535',
      orbA: '#246c62',
      orbB: '#99663c',
      accent: '#7cd0c3',
      particle: '#f3ebd8',
    },
  },
  '伴侣与家庭': {
    lightTop: '#e8e2dc',
    lightMid: '#efeae3',
    lightBase: '#f6ede4',
    lightGlowA: 'rgba(176, 118, 76, 0.24)',
    lightGlowB: 'rgba(72, 142, 130, 0.22)',
    darkTop: '#241e1b',
    darkMid: '#212220',
    darkBase: '#191817',
    darkGlowA: 'rgba(214, 152, 102, 0.2)',
    darkGlowB: 'rgba(110, 182, 170, 0.16)',
    line: '#8e6246',
    fluid: {
      bgTop: '#1b1513',
      bgBottom: '#191b1a',
      waveA: '#5c3c2b',
      waveB: '#7a523b',
      waveC: '#255c54',
      orbA: '#8a583d',
      orbB: '#2c6c63',
      accent: '#e3ad7f',
      particle: '#faeadd',
    },
  },
  '照护家人': {
    lightTop: '#dce6e2',
    lightMid: '#eaeae2',
    lightBase: '#f3ebe3',
    lightGlowA: 'rgba(66, 132, 124, 0.24)',
    lightGlowB: 'rgba(172, 132, 86, 0.2)',
    darkTop: '#162423',
    darkMid: '#1d2422',
    darkBase: '#181918',
    darkGlowA: 'rgba(104, 174, 166, 0.22)',
    darkGlowB: 'rgba(198, 152, 102, 0.16)',
    line: '#3d766f',
    fluid: {
      bgTop: '#0f1c1c',
      bgBottom: '#181d1c',
      waveA: '#204b48',
      waveB: '#2e6660',
      waveC: '#6e583e',
      orbA: '#2a6660',
      orbB: '#856947',
      accent: '#82cbc2',
      particle: '#e5f2ee',
    },
  },
  '日常与关系': {
    lightTop: '#d7ebe6',
    lightMid: '#e8efe9',
    lightBase: '#f2ede6',
    lightGlowA: 'rgba(48, 144, 128, 0.26)',
    lightGlowB: 'rgba(166, 146, 92, 0.2)',
    darkTop: '#132724',
    darkMid: '#192624',
    darkBase: '#161b1a',
    darkGlowA: 'rgba(98, 188, 172, 0.24)',
    darkGlowB: 'rgba(196, 168, 104, 0.15)',
    line: '#26786b',
    fluid: {
      bgTop: '#0b1d1b',
      bgBottom: '#141e1c',
      waveA: '#184f48',
      waveB: '#266d63',
      waveC: '#68603c',
      orbA: '#217065',
      orbB: '#807546',
      accent: '#78d4c4',
      particle: '#dcf5ef',
    },
  },
  '退休与晚年': {
    lightTop: '#e3e7dc',
    lightMid: '#eeeae0',
    lightBase: '#f6ede2',
    lightGlowA: 'rgba(148, 138, 86, 0.24)',
    lightGlowB: 'rgba(66, 138, 124, 0.22)',
    darkTop: '#21221b',
    darkMid: '#1f2420',
    darkBase: '#181816',
    darkGlowA: 'rgba(186, 168, 104, 0.2)',
    darkGlowB: 'rgba(102, 178, 164, 0.16)',
    line: '#6b7752',
    fluid: {
      bgTop: '#171913',
      bgBottom: '#181a18',
      waveA: '#474f32',
      waveB: '#5c6642',
      waveC: '#255c52',
      orbA: '#6c7349',
      orbB: '#2c6b60',
      accent: '#c4cb8f',
      particle: '#f1f2df',
    },
  },
};

const defaultPalette: StagePalette = stagePalettes['大学与深造'];

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function buildWaterPaths(seed: number): string[] {
  const waveA = 140 + (seed % 70);
  const waveB = 220 + ((seed >>> 4) % 90);
  const waveC = 310 + ((seed >>> 8) % 80);
  const drift1 = ((seed >>> 12) % 60) - 30;
  const drift2 = ((seed >>> 16) % 80) - 40;
  return [
    `M -40 ${waveA} C 260 ${waveA - 55 + drift1}, 540 ${waveA + 65 - drift2}, 860 ${waveA - 18} S 1180 ${waveA + 42}, 1320 ${waveA - 12}`,
    `M -40 ${waveB} C 240 ${waveB + 48 - drift2}, 520 ${waveB - 48 + drift1}, 840 ${waveB + 26} S 1140 ${waveB - 38}, 1320 ${waveB + 14}`,
    `M -40 ${waveC} C 280 ${waveC - 34 + drift2}, 580 ${waveC + 44 + drift1}, 900 ${waveC - 22} S 1160 ${waveC + 28}, 1320 ${waveC - 8}`,
  ];
}

export function sceneAtmosphere(sceneId: string, stage?: string): SceneAtmosphere {
  const palette = (stage && stagePalettes[stage]) || defaultPalette;
  const seed = hashString(sceneId || 'default');
  const orbX1 = 18 + (seed % 34);
  const orbY1 = 18 + ((seed >>> 5) % 28);
  const orbX2 = 58 + ((seed >>> 10) % 28);
  const orbY2 = 24 + ((seed >>> 15) % 36);

  return {
    stageLabel: stage ?? '人生节点',
    paths: buildWaterPaths(seed),
    fluidColors: palette.fluid,
    seed,
    style: {
      '--atmo-light-top': palette.lightTop,
      '--atmo-light-mid': palette.lightMid,
      '--atmo-light-base': palette.lightBase,
      '--atmo-light-glow-a': palette.lightGlowA,
      '--atmo-light-glow-b': palette.lightGlowB,
      '--atmo-dark-top': palette.darkTop,
      '--atmo-dark-mid': palette.darkMid,
      '--atmo-dark-base': palette.darkBase,
      '--atmo-dark-glow-a': palette.darkGlowA,
      '--atmo-dark-glow-b': palette.darkGlowB,
      '--atmo-line': palette.line,
      '--atmo-orb-ax': `${orbX1}%`,
      '--atmo-orb-ay': `${orbY1}%`,
      '--atmo-orb-bx': `${orbX2}%`,
      '--atmo-orb-by': `${orbY2}%`,
    },
  };
}
