import catalog from './catalog.json' with { type: 'json' };
import type { Choice, Pack, Person, Scene } from './types.ts';

interface NamedChoice {
  id: string;
  legacyPick?: number;
  label: string;
  next: string | null;
  result: string;
  person?: string;
  condition?: string;
  actionLabel?: string;
  passage?: string;
  afterEnd?: string;
}

type CatalogScene = Omit<Scene, 'choices'> & { choices: Choice[] | NamedChoice[] };
const base = catalog as unknown as { people: Record<string, Person>; scenes: Record<string, CatalogScene> };
const storyTerms = { school: '学校', campus: '校园', student: '新生' };

function storyText(text: string) {
  return text.replace(/\{\{(school|campus|student)\}\}/g, (_, term: keyof typeof storyTerms) => storyTerms[term]);
}
const jp = 'https://news.qq.com/rain/a/20250328A04ZME00';
const micro = 'https://m.21jingji.com/article/20210625/herald/3e4c333903532abfb7d29a65fce2ca5a.html';
const weeklyReport = 'https://www.thepaper.cn/newsDetail_forward_26715288';
const railReport = 'https://whwb.cjn.cn/resfile/2024-11-28/8/B2024-11-28A0801.pdf';
const sleeperReport = 'https://static.time-weekly.com/time-weekly/be98ba758687f66c110a1a844498c3cc/20251222/fc7f23768e534cfdb0e2b64912e9fedb.pdf';
export const people: Record<string, Person> = {
  ...Object.fromEntries(Object.entries(base.people).map(([id, [label, url, ending, links]]) =>
    [id, [storyText(label), url, storyText(ending), links]])),
  campusParcelWithHelp: ['大学报到 · 从广东独自到江大的匿名新生', 'https://hqc.ujs.edu.cn/2025/czxx.jsp?b166995bc=10&b166995bt=241&urltype=tree.TreeTempUrl&wbtreeid=1332&b166995bp=3', '晚上七点半独自到校后，请骑电动车路过的阿姨帮忙找快递站。对方陪同取件并帮忙搬运，第一晚的用品拿到了。'],
  returnWithLateCare: ['家庭和工作 · 用延时托管接上返岗的杜蕾', 'https://static.nfnews.com/content/202306/22/c7819459.html', '孩子上幼儿园以后，她去一家化妆品公司工作。孩子托管到六点后常哭闹，她工作一个月后再次辞职。'],
  fundPrototypeTests: ['读研奖金 · 为原型测试补上经费的李沁徽', 'https://finance.sina.cn/2025-09-09/detail-infpvyaw0701396.d.html?wm=3049_0015', '拿到研究生国家奖学金后，她把原先准备等毕业再做的测试提前，用这笔钱补上部件成本，与厂家进行了几轮测试。'],
  majorGraduateSwitch: ['升学 · 从学前教育跨考的谷雨萌', 'https://news.cdu.edu.cn/info/1006/47061.htm', '大三时决定跨考马克思主义理论。在准备考试的同时，她继续完成本科阶段的实习，后来被电子科技大学录取。'],
  transferAfterTeamClosure: ['工作 · 部门撤销后转岗的论坛作者 The Dread Pirate Buttercup', 'https://www.askamanager.org/2021/05/open-thread-may-14-15-2021.html', '部门撤销后转入不相关的工作。三个月后遇到新的内部机会，但在岗期限延长挡住了再次转岗，发帖时去留未定。'],
  internHotelSwitch: ['实习租房 · 酒店涨价后搬走的江江', 'https://app.bjtitle.com/8816/newshow.php?did=867950049830928&mood=&newsid=6191347&typeid=13&uid=0', '在广州实习时和室友按月住酒店，遇到提价后换了一家。实习结束回到武汉，正式入职后和室友合租了两居室。'],
  kittenFoster: ['日常 · 给小猫找领养的小熊', 'https://m.thepaper.cn/newsDetail_forward_7672065', '一窝五只小猫都找到了领养人。小熊从新主人的照片里看到了其中一只长大后的样子。'],
  keepBusDuringPregnancy: ['工作和家庭 · 在深圳坐高快巴士的宜霖', 'https://laborinfocn.com/articles/1897', '通勤持续到预产期前一个月。她考虑过搬家，最终放弃。采访记录到这段通勤经历。'],
  homeCareTeacher: ['安家 · 在青岛签约居家养老的曾老师', 'https://epaper.qingdaonews.com/qdzb/resfile/2023-07-10/A06/qdzb-20230710-A06.pdf', '独居时曾因旧病复发请邻居帮忙呼救。后来签约居家养老服务，受访时用了近一年，仍在家中生活。'],
  repeatShuExam: ['升学 · 再次报考四川大学的车梦婷', 'https://www.cdu.edu.cn/info/1058/2707.htm', '第一次考研失利后，她在家准备第二次考试，最终考取四川大学汉语言文字学专业硕士研究生。'],
  foodEditorToBeijing: ['跳槽 · 从本地美食号去北京的「拍拍」', 'https://www.huxiu.com/article/1991939.html', '从西点师转行进了家乡的美食推广号。2019 年去北京的大号，2020 年回到家乡，加入报社新媒体部继续做美食编辑。'],
  workInJinshanAgain: ['通勤 · 结婚后回金山工作的汪家昊', 'https://laborinfocn.com/articles/1637', '在市区换过几份工作，也曾住在公司附近。结婚后回金山工作、与妻子同住，通勤缩短到单程约半小时。', [['南方周末原刊', 'https://www.infzm.com/contents/235179?source=124&source_1=235452']]],
  retakeQuizWeight: ['重修 · 缺了一次小测的「abcysp」', 'https://icourse.club/course/19806/#review-26868', '在单变量微积分重修班错过一次小测后去找老师，那次小测的权重并入期末。他后来参加了期末考试。'],
  nurseryRefundMediation: ['育儿 · 和同班家长一起起诉退费的小美', 'https://www.sdcourt.gov.cn/wfhtqfy/443063/443232/8302794/index.html', '小美给不满三岁的孩子报了早教托班。机构停班后，她和同班家长一起起诉。多轮调解后，机构当场付清约定款项。'],
  ruoqiHalfDayCare: ['育儿 · 改请钟点工并自己带娃的若琦', 'https://www.lifeweek.com.cn/h5/article/detail.do?artId=173238', '在上海居家办公时，若琦对住家育儿嫂的照护方式产生顾虑。解封后她辞掉育儿嫂、换钟点工，随后辞职亲带，三个月后送孩子上半托。'],
  campusHiringAfterRetakes: ['重修 · 参加秋招的易宽', 'https://cetong.hrbust.edu.cn/2018/1210/c737a41752/page.htm', '大学里挂过四五门，有些补考、有些重修。他参加秋招，最初投硬件岗，后来准备产品岗面试并签约宇视科技。'],
  accompanyAtNursery: ['育儿 · 插班入托的可可一家', 'https://age06.edu.sh.cn/age06web/home/content/2024/7266371018300592128.html', '可可插班后常哭着要回家。妈妈与老师商量进园短时陪伴，孩子开始在她看得到的地方探索活动室，中午回家午睡。'],
  familyCareBriefing: ['照护 · 参加疗养院照护会议的一家人', 'https://www.worldjournal.com/wj/story/125008/9727174', '母亲出院后住进家人选的较近的疗养院。家人参加院方会议、整理联系和照护时间，也就饮食向院方提出了具体要求。'],
  pairedDeveloper: ['跳槽 · 跟带教结对上手的 Negin Melina S', 'https://medium.com/@nuggetnegin/reflections-of-a-junior-developer-who-changed-jobs-7-months-in-484bf39a4a5e', '换到初创公司后，她跟带教结对编程，从交付小功能逐步做到独立负责较大的功能。带教离职后，她开始在团队群里提问，也找其他同事结对。'],
  dongjingDriver: ['通勤 · 住在洞泾的同事', 'https://ep.shxwcb.com/2024/04/15/img/070415.pdf', '9 号线部分区段停运当天，她先提醒艾猛换路线。自己等了一小时没叫到车，最后开车去公司，十一点多到。'],
  hometownFoodEditor: ['跳槽 · 在惠州做美食小编的许苏韩', 'https://news.bandao.cn/a/1782654842646912.html', '第一次裸辞时，她离开做文案的蛋糕品牌，后来应聘惠州的本地美食生活公众号，两年里从小编做到内容策划。'],
  auditOfferAgain: ['跳槽 · 再联系事务所的审计从业者', 'https://www.reddit.com/r/Accounting/comments/1gjil3x/comment/lvddwjn/', '作者接受原事务所加薪加奖金后留任，次年升为主管。他重新联系曾给过经理岗录用的事务所，拿到同一岗位后接受了。'],
  roomForChildcare: ['通勤 · 为家里多腾空间的丽君和亮亮', 'https://www.lifeweek.com.cn/h5/article/detail.do?artId=215623', '孩子出生、老人加入带娃后，夫妻换租更远但更大、房租略低的房子。丽君通勤变长，有时加班太晚，亮亮会去接她。'],
  sijingMetro: ['通勤 · 从泗泾坐地铁到陆家嘴的艾猛（化名）', 'https://ep.shxwcb.com/2024/04/15/img/070415.pdf', '搬到松江泗泾后，她平时坐 9 号线换乘去陆家嘴。一次区段停运，她请丈夫开车送到另一条线的站点。'],
  opticsRetake: ['重修 · 科大评课社区作者「曹子凉」', 'https://icourse.club/course/709/#review-35808', '大三重修光学与原子物理时，可选的课程时段都有冲突。他走当年的个性化选课流程选入朱界杰老师的班，随后参加了期中、期末考试。'],
  nurseryAfterWork: ['育儿 · 复工后直接送托的小敏', 'https://mp.weixin.qq.com/s?__biz=MzU2MzQzOTg1Nw==&mid=2247519373&idx=1&sn=ad3dee90acfa7a698f1a4173fb1611b7&chksm=fd7dd4ae4d08e90cc33db400e43adad25860e7122e6d6de5aca56a3697d9ec4664832bb841fb#rd', '小敏曾辞职全职带孩子。再次找到工作并转正后，她和丈夫选了幼儿园托班，入托第二天和老师一起安抚孩子。'],
  nurseryMonitor: ['育儿 · 到现场查看日托监控的高女士', 'https://m.bjnews.com.cn/detail/166565212314774.html', '孩子身上接连出现伤痕，托班没有及时告知。高女士到园查看监控，后来签了园方要求的退费协议。'],
  closerCareHome: ['照护 · 把父母迁入社区养老院的朱玲一家', 'https://www.sohu.com/a/231759962_786236', '朱玲和弟弟实地看过三个社区院点，父母从河北的养护中心迁到北京亚运村。迁入第一周，弟弟每天探望。', [['朱玲自述，初次入住养护中心', 'https://m.thepaper.cn/newsDetail_forward_1594024']]],
  retakeWithRoommates: ['重修 · 一边上专业课一边补旧课的闻明帅', 'https://news.ecust.edu.cn/2020/0619/c160a123730/pagem.htm', '他大一有六七门课没过，大二在室友帮助下边上专业课边重修，到大三补完。毕业前报考本校研究生，英语差一分后转向求职。', [['文汇报原版第 5 版', 'https://dzb.whb.cn/imgPath/2020-06-18/50618.pdf']]],
  commuteMoveTogether: ['通勤 · 搬去和伴侣同住的「狗空蓝」', 'https://sspai.com/post/103475', '曾把住处搬到离公司约二十分钟的地方，之后搬去和伴侣同住。通勤回到约一小时，两人后来又一起选了兼顾双方上班的住处。'],
  jobOfferStay: ['跳槽 · 拿到录用后与原公司沟通的牛客作者', 'https://www.nowcoder.com/discuss/858034737464475648?sourceSSR=users', '第一份工作期间拿到外部录用，谈过待遇和工作内容后留任。实际没有得到更多想做的项目，几个月后重新投递并赴上海工作。', [['牛客作者后续，空窗后在广州入职', 'https://www.nowcoder.com/feed/main/detail/056b4cfd8bb54317bbda866929be7e2c?sourceSSR=users']]],
  duChildcare: ['育儿 · 请外婆来长沙接手的杜红', 'https://www.hunantoday.cn/news/xhn/202307/18374870.html', '辞退临时照料孩子的邻居后，母亲从湖北来帮了半个月。孩子后来跟外婆回湖北，杜红受访时每月回去探望一次。'],
  niniChildcare: ['育儿 · 居家带娃并接兼职的妮妮', 'https://www.jiemian.com/article/5722923.html', '离开运营工作后帮同学做社群运营。孩子满两岁、有长辈在家帮忙时，她重新找工作。'],
  replayRetake: ['重修 · 科大评课社区作者「比卡比卡」', 'https://www.icourse.club/course/12386/?rating=5&sort_by=upvote', '线性代数重修和另一门课冲突。作者每周补看录像、做讲义习题，之后自述期末九十多分。'],
  freelanceGap: ['求职 · 离职后接线上写稿的李耳', 'https://www.lifeweek.com.cn/h5/article/detail.do?artId=211024', '合同到期后主动不续，找了三个月工作仍没有着落，靠朋友介绍接线上写稿。后来把求职范围扩大到北京并找到工作。'],
  commuteSongjiang: ['通勤 · 从金山搬到松江的金萱', 'https://www.infzm.com/contents/235179?source=124&source_1=235452', '从金山去杨浦上班近一年，她辞职后和丈夫在松江租房。第二份工作离丈夫公司较近，两人一起开车上班。', [['同篇采访完整转载', 'https://laborinfocn.com/articles/1637']]],
  careVisitTeam: ['照护 · 使用定点上门护理的赵红一家', 'https://paper.people.com.cn/rmrbwap/html/2021-09/22/nw.D110000renmrb_20210922_1-12.htm', '邢台赵红和哥哥原本轮流照顾卧床的母亲。办理长护险后，定点护理员和巡诊医生实际到家，换胃管也能在家中安排。'],
  careKeepRotation: ['照护 · 继续与妹妹轮班的李健（化名）', 'https://finance.sina.cn/china/gncj/2021-03-12/detail-ikknscsi2318027.d.html', '考察多家机构后仍与妹妹每周轮班。询问过长期护工，受访时还找不到适合的人。'],
  cityChildcare: ['育儿 · 继续上班的徐婷（化名）', 'https://www.xinhuanet.com/politics/2018-05/23/c_1122876329.htm', '她保留了工作。临时请育儿嫂之后试了三家日托，受访时选的是和公司同一栋楼的那家。'],
  physicsRetake: ['重修 · 物理课与其他课程撞课的学生', 'https://think.sina.cn/doc--ifzyqqiq7038534.d.html?vt=4', '采访记录了找老师说明撞课、补交作业和重修仍未通过。本人另有公开回应，确认没看到试卷，并对报道中的部分解读有异议。', [['付云皓的公开回应', 'https://www.jiemian.com/article/2113888.html']]],
  jobFirstQuit: ['跳槽 · 从杭州离职后去上海的陈乐（化名）', 'https://www.thepaper.cn/newsDetail_forward_26098189', '第一次辞职是在 2021 年。离开杭州的电商公司后，她经历了近四个月没有固定收入的阶段，后来在上海找到工作。'],
  jobKeepSalary: ['跳槽 · 牛客作者「蜗牛努力往上爬」', 'https://www.nowcoder.com/discuss/366306672770392064', '第一份工作第八个月开始准备跳槽。工作与求职并行约两个月，拿到多份录用后去了更想去的公司。'],
  commuteMoveNear: ['通勤 · 从昌平搬到海淀的张圆', 'https://www.jiemian.com/article/2750623.html', '她为缩短通勤搬到公司五公里内。后来换了工作、收入增加，又换住大主卧，坐公交约十五分钟到公司。'],
  commuteStayEast: ['通勤 · 住在北京东五环附近的小周', 'https://www.jiemian.com/article/2750623.html', '住处留在东五环附近。后来因原公司拖欠工资换了工作，新的上班路超过一小时，还多了一段公交。'],
  sharedCareHome: ['照护 · 成都陈家四兄妹', 'https://m.thepaper.cn/newsDetail_forward_2275572', '母亲长期卧床，四个子女轮照。2018 年实际请了居家护工，保险待遇和兄妹共同负担费用。', [['成都全搜索新闻网的家庭采访', 'https://www.sohu.com/a/242039695_120237']]],
  sharedCareCenter: ['照护 · 重庆按月轮班的三兄妹', 'https://www.cqnews.net/1/detail/1195990175529848832/web/content_1195990175529848832.html', '一家人先后向几家机构咨询，后来选择了双福街道的认知障碍照护专区。三人分担每月三千多元。', [['重庆日报原版，含探望记录', 'https://epaper.cqrb.cn/cqrb/2023-10/25/011/cqrb20231025011.pdf']]],
  retakeTalk: ['重修 · 去找老师讲解题思路的学生', 'https://www.zhihu.com/answer/840505206', '答主记录到大学课程全部通过。后来他又准备过考研，文章没有交代二战结果。'],
  quitTeacher: ['离职 · 在同一家幼儿园工作十年的答主', 'https://www.zhihu.com/question/2091789808389583318/answer/2098360775173726582', '第一次辞职后，花了几个月才缓过来。后来再换工作时，她先确定住处、留够储备金。'],
  quitJobSearch: ['离职 · 辞职后在招聘网站找工作的答主', 'https://www.zhihu.com/question/2091789808389583318/answer/2104176600933782525', '裸辞两个月后先接了面试即录用的工作。后来再找工作改成在职投递，不到一个月有回音。'],
  moveNearJob: ['租房 · 把通勤放进谈薪的答主', 'https://www.zhihu.com/question/9681816989/answer/106364322314', '新工作做了一个多月后搬家。房租涨了，通勤时间至少缩短一半。'],
  moveBeforeStarting: ['租房 · 入职前从上海搬到苏州的主播', 'https://www.xiaoyuzhoufm.com/episode/69bcf7c43c625cc5ae48c5f6', '她在入职前签下离公司不远的房子，冒雨搬进新家。搬运中几次被临时加价，后来办完了入职。'],
  declineLowOffer: ['求职 · 在门店面试后拒绝低薪录用的答主', 'https://www.reddit.com/r/jobs/comments/11k5hj6/comment/jb8ga8g/', '答主拒绝了实际时薪低于招聘广告的门店工作。一周后，另一家公司给了时薪高一倍的录用机会。'],
  hospitalDaycareAfterFamily: ['家庭 · 把孩子送到医院托班的董武松', 'https://paper.people.com.cn/rmrb/pc/content/202505/30/content_30076327.html', '夫妻都在宜昌工作。岳母要回老家帮农忙，女儿在医院的托育中心上托班，董武松上下班接送。'],
  moveFarForRent: ['租房 · 从市区搬到房山的答主', 'https://zhuanlan.zhihu.com/p/2058850448698824409', '房租每月少付约两千二。地铁时间变长，写下这段经历时开始考虑要不要离开北京。'],
  schoolUniform: ['小学 · 到校服循环驿站取衣服的学生', 'https://zjnews.zjol.com.cn/zjnews/202412/t20241213_30707030.shtml?mode=m2pc', '孩子午休时到学校的循环驿站，领到合身的冲锋衣和棉袄。报道记录到领衣服当天。'],
  groupUniform: ['小学 · 在家长群买旧校服的家长', 'https://news.qq.com/rain/a/20250818A02JS900', '一位匿名家长在群里低价买了几套校服，拿回家洗了两遍。'],
  requestLeave: ['小学接送 · 找主管请假的家长', 'https://news.dahe.cn/2024/09-13/1816644.html', '原来每周有一天需要提早接孩子。后来周五也取消了延时，家长向问政平台反映，主管部门回复可以找班主任协商。', [['顶端新闻采访转载', 'https://www.sohu.com/a/808531325_121434698']]],
  afterSchool: ['小学接送 · 给孩子报晚托的家长', 'https://news.dahe.cn/2024/09-13/1816644.html', '家里没有老人接孩子，学校的延时服务结束也赶不上。采访时已经用上付费晚托。', [['顶端新闻采访转载', 'https://www.sohu.com/a/808531325_121434698']]],
  aftercareTeacher: ['小学接送 · 留到最后一名学生离校的班主任', 'https://news.66wz.com/system/2021/09/02/105398885.shtml', '学校托管五点半结束，最后一名学生五点五十被家长接走。班主任随后从校门口回食堂吃饭。'],
  aftercareRenewal: ['小学接送 · 继续上社区晚托的小艺', 'https://www.jiangmen.gov.cn/home/sqdt/pkzx/content/post_3549198.html', '妈妈下班晚。小艺参加了白沙社区五月开办的晚托班，新学期开学时继续报名。'],
  specialMeal: ['小学午饭 · 从回家吃到留校用餐的孩子', 'https://news.qq.com/rain/a/20250319A09CXU00', '食物过敏让这名学生起初午间要回家。食堂开了专窗后，可以留在学校和同学一起吃。'],
  mealDelivery: ['小学午饭 · 由家里送饭的一户', 'https://www.gzstv.com/a/f944566abb554380a3c93da4546eef37', '长辈原先用饭桶送午饭。后来学校有能力为孩子单独配餐，家里才不用天天送。'],
  dayCare: ['家庭照护 · 每天接送老人日托的一户', 'https://zjnews.zjol.com.cn/zjnews/202412/t20241201_30680887.shtml', '家属从全天在家照护改为白天送社区日托，早上九点送去，下午四点接回，夜里仍由家人照料。'],
  respite: ['家庭照护 · 临时安排托管的照护者', 'https://epaper.cqrb.cn/cqrb/2021-10/14/007/cqrb20211014007.pdf', '自己住院时第一次安排养老服务站托管。之后遇上看病或孩子家长会等事务也会使用，三个月用了五六次。'],
  flute: ['退休后学习 · 在街坊学习点练葫芦丝的人', 'https://paper.people.com.cn/rmrbhwb/pc/content/202607/09/content_30167587.html', '他在家附近的学习点练习葫芦丝，学会一些技巧后也教给邻居。'],
  cube: ['退休后学习 · 在养老院学魔方的人', 'https://paper.people.com.cn/rmrbhwb/pc/content/202607/09/content_30167587.html', '住处附近行动不便，便在院里参加魔方课。练了半年左右学会复原，后来还跟队参赛。'],
  helpTeachCube: ['晚年学习 · 学会魔方后帮忙授课的刘春英', 'https://www.icswb.com/h/151/20240318/862294.html', '刘春英见老伴给孩子上魔方课忙不过来，主动学了魔方，学会后在他上课时帮忙。'],
  boardingHighSchool: ['升学 · 支持孩子去下沙住校的父亲', 'https://edu.sina.com.cn/exam/2007-03-19/105975053.html', '报道中的单书阳是化名。家里原本希望他在家附近上高中，最后支持他保送杭四中。他在下沙校区住校，受访时成绩保持在班级前三。', [['钱江晚报同一采访转载·故事一', 'https://edu.dbw.cn/system/2007/03/20/050741923.shtml']]],
  palliativeAtHome: ['照护 · 请家庭医生上门的叶女士一家', 'https://paper.people.com.cn/rmrbhwb/pc/content/202510/14/content_30109121.html', '叶女士频繁往返医院，希望留在家中。女儿联系社区家庭医生后，团队定期上门，后来母亲在家人的陪伴下在家离世。'],
  mountainChangeRoute: ['泰山 · 到中天门改乘大巴的 Shaun', 'https://cniter.github.io/posts/abe58f8c.html', '下山时原定东门方向因修路走不通，索道又要等约两小时，便改走来时的路。到中天门腿脚不适后改乘大巴。'],
  reapplyAfterEmployment: ['求学 · 本科毕业后先工作的 John', 'https://www.sohu.com/a/666137572_121124020', 'John 本科时没达到英国硕士的语言要求，毕业后先工作。八年后在职备考、重新申请，拿到利物浦大学的录取。'],
  sendPregnancyTestPhoto: ['伴侣 · 发了试纸照片的花花', 'https://www.thepaper.cn/newsDetail_forward_4179955', '花花发现可能怀孕，先把试纸照片发给男友。她到两家医院检查确认后，和男友当面商量。'],
  keepSeparateSalaryCard: ['家庭 · 让丈夫保留工资卡的赵蓉蓉', 'https://www.qingdaonews.com/content/2009-10/14/content_8169730.htm', '赵蓉蓉不收丈夫的工资卡。丈夫每月交部分工资和工资单，家里有急用再另外商量。'],
  bikeToBusForWork: ['通勤 · 骑车接公交的 MMACH 5', 'https://www.bikeforums.net/16394116-post3.html', '换工作后骑全程太累，夫妻又只有一辆车。答主把周二、周四留作休息日，需要时骑到公交站再换乘。', [['论坛同帖全文', 'https://www.bikeforums.net/commuting/929093-asking-too-much-just-matter-conditioning-printthread.html']]],
  packLunchWithSchoolFruit: ['小学午饭 · 从家里带午饭的家庭', 'https://www.reddit.com/r/Celiac/comments/1taj1cr/comment/olbdvhq/', '家长说，试过一次学校提供的无麸质午餐，后来由家里准备午饭，孩子还会在学校拿苹果。'],
  splitAfterHolidayRotation: ['春节 · 第二年各自回家的严女士', 'https://news.qingdaonews.com/zhongguo/2014-01/24/content_10247201.htm', '夫妇婚前约好轮流去两家过年，第一年去了丈夫家。第二年丈夫临时想回自己家，严女士坚持回娘家，两人分开过年。'],
  workAndRotateElderCare: ['照护 · 与兄弟姐妹轮流照护的受访者 N8', 'https://www.scribd.com/document/829530982/中国失能老年人家庭护理者支持政策研究-姜腊', '老人有两个儿子、两个女儿。子女继续上班，也轮流照顾老人，并请了一位护工分担。'],
  keepContactAfterMessages: ['老同学 · 恢复联系后常聊天的答主', 'https://www.reddit.com/r/Millennials/comments/1i8ziu4/comment/m8xur2b/', '大学时认识的人开始在社交平台发来音乐视频和图片。两人发现还喜欢同一些乐队，后来一直保持联系。'],
  stopContactAfterMessages: ['老同学 · 重新联系后减少往来的答主', 'https://www.reddit.com/r/Millennials/comments/1i8ziu4/comment/m8ykbni/', '答主主动尝试恢复与大学同学的联系。聊了一段时间，她发现很难接上对方的话题，渐渐停止聊天，也觉得遗憾。'],
  leaveClubToPrepare: ['大学 · 退出社团后备考的罗逸文', 'https://news.sciencenet.cn/sbhtmlnews/2016/9/316334.shtm?id=316334', '罗逸文的课余时间原来大多用在社团。到大四，他已退出社团，开始准备考研。'],
  startWorkBeforeGraduateStudy: ['就业 · 先入职会计师事务所的朱伟伟', 'https://tidenews.com.cn/news.html?id=3000892', '朱伟伟原来优先考虑考研。面试后，他接受了录用，实际入职毕马威杭州分所。'],
  stayEmployedAfterDebt: ['工作 · 完成债务重整后仍做工程工作的梁文锦', 'https://m.bjnews.com.cn/detail/1689816844168703.html', '梁文锦回到消费电子行业做工程师，完成重整计划后仍在做工程工作。他说有合适的机会再考虑创业。', [['新京报采访转载', 'https://www.sohu.com/a/704479243_114988'], ['还债后的回访', 'https://sjb.qlwb.com.cn/qlwb/PDF/20230802/A16.pdf']]],
  declineRelocationOffer: ['求职 · 待业时拒绝异地录用的技工学徒', 'https://www.reddit.com/r/careerguidance/comments/1tymtel/unsure_if_i_should_reach_out_again_after/', '学徒被裁后待业超过一年。收到须自费搬往外地的录用，考虑了几天后拒绝，发帖时仍待业。'],
  declineOneDayOffer: ['求职 · 拒绝限时录用的 The New Wanderer', 'https://www.askamanager.org/2022/08/open-thread-august-26-27-2022.html#comment-3985781', '被裁后仍在待业，一家公司面试当天打来电话录用，最多给 24 小时考虑。手头还有其他面试，答主谢绝了录用，之后有一段时间没收到别的录用。'],
  piano: ['退休后学习 · 六十二岁报名学琴的人', 'https://opt.cas.cn/ltb/dx/zpzs/wx/202601/t20260109_8099172.html', '照护家人的时间松一些以后，从五线谱入门。写下经历时已经坚持六年。'],
  taiChiJob: ['退休后教学 · 社区学堂的兼职老师', 'https://china.zjol.com.cn/gnxw/202503/t20250319_30887495.shtml?v=1.0', '参加社区学堂招募，经过面试，在养老服务中心教太极入门。'],
  taiChiVolunteer: ['退休后教学 · 进学校带社团的志愿者', 'https://www.ningshan.gov.cn/Content-2960820.html', '和学校老师配合，长期教小学社团练太极剑。之后志愿团队也接了中学选修课的辅导。'],
  manage: ['大学 · 读管理后重新选择的人', 'https://www.thepaper.cn/newsDetail_forward_12331523', '他先听父亲的安排进了管理学院。大二谈过退学，家里起初反对，他回去继续读，到大三下才办手续，后来重新参加高考。'],
  arch: ['大学与工作 · 保住建筑志愿的电大蛙泳王', 'https://www.zhihu.com/en/answer/106260709', '他换了一所学校，仍选择建筑。本人说从 2010 年起在北京从事建筑设计。'],
  transfer: ['大学 · 从历史转到英语的媛来很快乐', 'https://www.zhihu.com/en/answer/390823540', '转专业后一年要补两年的课，工作日早上七点就要开始上课，部分课程免听也仍要考试。'],
  beauty: ['毕业求职 · 用内容作品找工作的人', 'https://www.chinanews.com/hr/2020/07-20/9243173.shtml', '她在日本用做美妆短视频的经验找到了当地公司的岗位。签约之后，她打算一边工作一边学妆造。'],
  hobbyGame: ['工作和创作 · 业余做游戏的开发者', 'https://www.gameres.com/913781.html', '他继续在原公司上班，业余自学做手机游戏。曾与发行商合作做 PC 版，合作中的作品下架后，新作改成自己发行。', [['开发者的知乎自述', 'https://www.zhihu.com/en/answer/2658672485']]],
  dance: ['工作和创作 · 离职学街舞的粥粥', 'https://www.zhihu.com/en/answer/919298171', '从电商岗位离开后，她报了街舞课。后来把练舞留作日常锻炼，职业方向另外找。'],
  writer: ['工作和创作 · 辞掉前台的编剧', 'https://m.jiemian.com/article/4851303.html', '俱乐部邀请她做小编剧后，她辞掉前台工作。其后一段时间依靠母亲帮忙付房租和生活费，继续写段子和上台。'],
  kitchen: ['工作和照护 · 离职后接厨活的人', 'https://huacheng.gz-cmc.com/pages/2023/01/30/56243d54b85241dcacb7e3c9c7d2b67a.html', '父亲还需要自己照顾，她和伴侣商量后离开原工作。午间去做两小时厨活，常到下午两点以后才顾得上吃自己的饭。'],
  selfPublish: ['创作 · 自主发行的小团队', 'https://eastshade.com/postmortem-eastshade/', '团队自己安排发售，请外部伙伴做公关和移植。发布前暴雪停电，恢复供电后才赶在发售前传上最新版本。'],
  simpleWedding: ['结婚 · 先登记后来简办仪式的一对', 'https://www.zaobao.com.sg/news/china/story20240505-3491610', '两人登记后原本没打算办婚礼。父母多次催促后，他们商量办一场简约婚礼，省去堵门、接亲和闹洞房。'],
  photoWedding: ['结婚 · 登记日只请跟拍的一对', 'https://www.zaobao.com.sg/news/china/story20240505-3491610', '两人领证当天请人拍摄从民政局领证的过程，作为仪式记录。受访时说原本就没打算办婚礼。'],
  travelAfterRegistration: ['结婚 · 领证后去旅行的刘念', 'https://m.thepaper.cn/newsDetail_forward_20382169', '刘念和伴侣把钱留给装修和旅行。两人在陕西领证，第二天飞往杭州，旅行了两周。'],
  schoolCodingLab: ['求学 · 在学校机房练编程的肖婷', 'https://edu.cri.cn/2021-12-06/797d349d-8045-2d39-dac0-24d1947ff3ba.html', '肖婷上五年级时参加了学校创客小组，常在午间去机房练习。她做的游戏获得追梦营云南分营一等奖。'],
  requestSlidesBeforeClass: ['求学 · 提前向老师要课件的朱苓君', 'https://news.fudan.edu.cn/2023/0112/c1247a133737/page.htm', '朱苓君在复旦读社会工作硕士时，用提前要到的课件预习，也请同学转换无法用软件读取的图表。', [['入职后上第一堂课的报道', 'https://www.globalpeople.com.cn/waphtml/channel/166/118848.html']]],
  cornChildcareReturn: ['返岗 · 转到乙方市场岗位的玉米', 'https://www.jiemian.com/article/5722923.html', '玉米从北京辞职回老家带孩子，重新找工作时经历多次面试。后来去了乙方公司，受访时已工作近两年。'],
  pitchNextGame: ['独立游戏 · 再次寻找发行商的 Marco Guardia', 'https://www.resetera.com/threads/surviving-2023-a-behind-the-scenes-look-at-the-state-of-the-industry-from-an-indie-studios-perspective.799461/', 'Marco Guardia 为新作签了发行合同，拿到资助后成立小团队。发行商后来停了资助，他重新找资金，到 2023 年底暂停了项目。'],
  partnerForSandrock: ['独立游戏 · 《沙石镇时光》的帕斯亚团队', 'https://www.focus-entmt.com/en/news/focus-entertainment-partners-up-with-pathea-games-and-becomes-the-publisher-of-my-time-at-sandrock-on-pc', '帕斯亚在抢先体验阶段与 Focus Entertainment 合作发行《沙石镇时光》亚洲以外的 PC 版，随后推出正式版。', [['正式版发售公告', 'https://www.focus-entmt.com/en/news/my-time-at-sandrock-full-release-is-now-live-with-multiplayer-on-pc'], ['帕斯亚的前作主机版更新说明', 'https://www.reddit.com/r/mytimeatportia/comments/mlyppq/'], ['前作的发行和主机移植记录', 'https://pinglestudio.com/cases/my-time-at-portia/']]],
  noCertificate: ['伴侣 · 办了仪式继续共同生活的一对', 'https://huacheng.gz-cmc.com/pages/2025/04/09/4ebe7f5e45b446418b337c5b4f2ecedf.html', '婚礼之后，两人在共同生活中商量决定不领证，后来把这个安排告诉了双方父母。'],
  separateHoliday: ['婚后过年 · 各回自己家的一对', 'https://m.bjnews.com.cn/detail/1773555202019164.html', '两人延续恋爱时谈过的安排。她飞上海，计划见完朋友再坐高铁到泰州，他留在成都和父母过年。'],
  togetherHoliday: ['婚后过年 · 带两边父母到祖宅的一对', 'https://m.thepaper.cn/newsDetail_forward_26389704', '一家人去了邯郸祖宅过除夕。初一跟着跑亲戚，又碰到了在天津过年时没有经历过的拜年方式。'],
  twoPeople: ['共同生活 · 维持两人生活的一对', 'https://www.thepaper.cn/newsDetail_forward_10445301', '两人维持不生育的选择。受访者从三十岁开始关注养老机构，并开了一个账户每月存钱。'],
  reconsider: ['共同生活 · 重新考虑生育的饭饭', 'https://www.huxiu.com/article/4828686.html', '她原先决定不生，伴侣尊重她的决定。母亲和爱犬离世后，她改变主意，开始为备孕做准备。'],
  bj: ['张家口—北京 · 在北京租过房的通勤者', jp, '一家人商量过后，他把租房开支改用于每天往返。采访时已进入第三年，通常早上六点前出门，晚上回家陪孩子。'],
  ty: ['太原—北京 · 每周往返的程序员', jp, '他从周日下午返京改为周一三点起床出发。遇到大雪曾提前走，也曾在大雨中从凌晨走到下午才到北京。采访时打算继续每周往返。'],
  hz: ['惠州—深圳 · 一起上下班的夫妻', jp, '他们试过约半年的公共交通后买了电车。高峰期单程约一个半小时，采访时还在开车往返。孩子上学后怎么住，当时尚未定下来。'],
  sj: ['石家庄—北京 · 两地轮流探望的夫妻', micro, '周末有时他回石家庄，有时伴侣来北京。受访时他们仍用这种办法见面，没有交代之后何时结束两地生活。'],
  xg: ['孝感—武汉 · 从公路换到铁路的通勤者', railReport, '适合下班的列车调整后，他周一到周四重新开车，周五还坐高铁。采访时，他已经认识了几位有需要时能相互拼车的人。'],
  sy: ['十堰—襄阳 · 每天赶普速列车的通勤者', sleeperReport, '母亲手术后，他持续从十堰去襄阳上班。采访时每天五点多起床，打车到站，再坐固定的一班普速列车。'],
  ft: ['惠州—深圳 · 为了通勤换岗的受访者', micro, '她离开了常加班的南山岗位，换到福田一家培训机构，工资少了一半。后来通常能在傍晚六点半前回到惠州。'],
  tz: ['台州—上海 · 仍与伴侣异地的家庭', weeklyReport, '他接儿子和母亲到上海，妻子仍在台州。孩子想念妈妈，他在原有返家频率上增加了家庭自驾游，也会把自己和孩子在上海的日常发给妻子。'],
  he: ['河北—北京 · 两地分担照护的夫妻', weeklyReport, '丈夫在北京上班、周末回家。妻子留在河北照顾婆婆，也试过找工作和做线上家教。老人病时丈夫会请假回来搭手。']
};
export const scenesInDataFile: Record<string, Scene> = {
  splitDaycareDropoffAndPickup: {
    who: 'careReturn',
    title: '孩子上了托班，早晚得有人接送',
    text: '孩子已经开始上托班，托费里包含可以晚一点接的延时安排。工作日得有人分别负责早上和晚上。',
    passages: { 0: '看多妈口述第 3 节末尾，夫妻早送晚接、晚上和周末陪伴及持续九个多月' },
    choices: [
      ['伴侣早上送，你下班接', null, '同一间托班用了九个多月。家里也分了工，你晚上陪孩子、哄睡，伴侣周末陪伴。']
    ]
  },
  sendChildToHalfDayCare: {
    who: 'ruoqiHalfDayCare',
    title: '自己带了三个月，有半托班可以上了',
    text: '你已经辞职亲自带孩子，家里也换成了钟点工。后来孩子有半托班可以上。',
    chapterOpening: '辞职在家照顾孩子已经三个月，家里换成了钟点工帮忙。现在有了半托班，可以考虑把白天的一部分交给托班。',
    passages: { 0: '看三联读者微辰记录最后一段，三个月后送半托及开始规划创业' },
    choices: [
      ['把孩子送去上半托班', null, '孩子开始上半托。你也腾出一部分时间，开始考虑做点自己的事。']
    ]
  },
  coordinateClashingRetakes: {
    who: 'repeatStudent',
    compareAfter: ['retakeMorning'],
    title: '重修的课和新课撞在一起，怎么安排？',
    text: '落下的内容可以补，可同一时间要去两个教室，总得先把课表上的冲突处理掉。',
    actionLabels: { 1: '走个性化选课，换到能上的重修班' },
    passages: {
      0: '看附链华西都市报采访中何颖说与老师商量两门课分节去、再补内容，以及大三各科成绩的段落',
      1: '看曹子凉 2021 春课程原评开头，光学与原子物理撞课及用个性化选课进入朱老师班',
    },
    passageSources: { 0: 'https://news.sina.com.cn/s/2018-06-24/doc-iheirxye9082888.shtml' },
    choices: [
      ['先和老师说好，两门课各去一节，落下的回去补', 'planAfterSchoolRetakes', '你在一些撞课时这样安排，大三各门课最后都在八十五分以上。这一年，你也开始考虑毕业后的去向。'],
      ['用个性化选课，选进朱老师的重修班', 'takeOpticsRetakeExams', '你走了当年的个性化选课流程，排进了能去上课的班。接下来还要准备两次考试。', 'opticsRetake']
    ]
  },
  planAfterSchoolRetakes: {
    who: 'repeatStudent',
    compareAfter: ['coordinateClashingRetakes'],
    title: '专业课逐渐补起来，毕业前先准备什么？',
    text: '课要一门门补，毕业去向也要开始准备。你接下来要把时间留给备考，还是赶上秋招？',
    passages: {
      0: '看附链华西都市报采访中何颖谈搬到校外备考，以及中国青年网采访里最初的报考目标',
      1: '看易宽自述开头，按专业和实习投硬件岗、拿到海尔与欣旺达的录用及在现场投产品岗',
    },
    passageSources: { 0: 'https://news.sina.com.cn/s/2018-06-24/doc-iheirxye9082888.shtml' },
    choices: [
      ['决定考研，搬到学校附近复习', 'raiseGraduateExamTarget', '你搬进学校附近的出租屋，开始准备研究生考试。起初考虑的学校包括电子科技大学。'],
      ['参加秋招，先按专业和实习经历投硬件岗', 'considerProductRoleAtHiringFair', '你拿到海尔和欣旺达的录用。招聘现场还有一家在招产品经理，你想弄清这个岗位做什么。', 'campusHiringAfterRetakes']
    ]
  },
  raiseGraduateExamTarget: {
    who: 'repeatStudent',
    title: '复习了几个月，进度比想的快',
    text: '准备了几个月，你觉得复习进度比刚开始估计的好。',
    afterEnd: { 0: 'attendInstituteInterviews' },
    passages: { 0: '看中国青年网对何颖的采访，三次设定目标及初试进入复试的段落' },
    choices: [
      ['先调到上海交大，报名时再把目标改到北大', null, '两次调整后，初试成绩进了复试名单，自述排名第十一。']
    ]
  },
  attendInstituteInterviews: {
    who: 'repeatStudent',
    title: '进了复试，同场有人已经有专利和论文',
    text: '初试过了，接下来是几家研究所的面试。同场考生有人手里已经有专利和论文，你更担心这一关。',
    ending: '何颖参加四家研究所的面试，最终被北京大学录取。',
    passages: { 0: '看中国青年网对何颖的采访，何颖谈复试时的顾虑、四家研究所面试和录取的段落' },
    choices: [
      ['继续参加研究所的面试', null, '你前后面了四家研究所，最终被北京大学录取。']
    ]
  },
  considerProductRoleAtHiringFair: {
    who: 'campusHiringAfterRetakes',
    title: '手里有了硬件岗录用，又看见一个产品岗',
    text: '你在招聘现场投了一个产品岗，查了资料后开始对它感兴趣。',
    afterEnd: { 0: 'signProductRoleAfterInterview' },
    passages: { 0: '看易宽自述第一段，现场发现产品岗、回去查资料准备面试并拒绝欣旺达录用的经过' },
    choices: [
      ['准备产品岗面试，谢绝欣旺达的录用', null, '你拒绝了欣旺达的硬件岗录用，把时间用来查产品岗资料和准备面试。']
    ]
  },
  signProductRoleAfterInterview: {
    who: 'campusHiringAfterRetakes',
    title: '放下硬件岗录用，轮到产品岗面试',
    text: '你已经查过产品岗的资料，也做了面试准备。大学时跟着老师做过的大创项目，是面试时可以讲的经历。',
    actionLabels: { 0: '去参加产品岗面试' },
    ending: '易宽在秋招中转向产品岗，拿到宇视科技的录用并签约。',
    passages: { 0: '看哈尔滨理工大学刊登的易宽自述，从准备面试、展示项目经历到拿到宇视科技录用和签约' },
    choices: [
      ['去面产品岗，拿到录用后签约', null, '准备过的岗位资料和项目经历让你有东西可讲。你拿到宇视科技的产品岗录用并签约。']
    ]
  },
  takeOpticsRetakeExams: {
    who: 'opticsRetake',
    compareAfter: ['coordinateClashingRetakes'],
    title: '选上重修班，平时考核和期末怎么安排？',
    text: '重修班的课排进来了，成绩还要看平时考核和期末。先把眼前能考的一项弄清楚。',
    passages: {
      0: '看曹子凉 2021 春原评第三段，光学期中一道不会的选择题及原子物理期末的难度',
      1: '看 abcysp 的单变量微积分评课末段，错过一次小测后与老师商量分值的经过',
    },
    choices: [
      ['参加光学期中考和原子物理期末统考', 'recordOpticsRetakeExperience', '你在期中遇到一道不会的选择题，觉得期末更难。出分后，你回想起那些作业和卷上的题。'],
      ['错过一次小测后，去和老师商量计分', 'sitCalculusFinalAfterMissedQuiz', '老师把那一次小测的权重并到期末。接下来还要参加期末考试。', 'retakeQuizWeight']
    ]
  },
  recordOpticsRetakeExperience: {
    who: 'opticsRetake',
    title: '两场重修考试都考完了',
    text: '光学期中按班出题，原子物理期末统考。作业和老师补充过的内容也出现在考试里。',
    passages: { 0: '看曹子凉 2021 春原评的作业、考试与给分三段' },
    choices: [
      ['写下碰到的考题，并提醒后来的人看懂作业', null, '你在评课里记下期中卡住的题和期末涉及的课堂补充内容，也写了自己对成绩的正面评价。']
    ]
  },
  sitCalculusFinalAfterMissedQuiz: {
    who: 'retakeQuizWeight',
    title: '那次缺的小测并入期末',
    text: '这是任课老师针对那一次缺测作出的安排。期末考试照常进行。',
    passages: { 0: '看 abcysp 的单变量微积分评课开头自报卷面六十八分和总评绩点' },
    choices: [
      ['按这项安排参加期末考试', null, '你的期末卷面是六十八分，自述总评绩点为 3.0。']
    ]
  },
  settleNewNurseryAtDoor: {
    who: 'nurseryAfterWork',
    compareAfter: ['hireAfterReturn'],
    title: '刚入托，孩子到门口就哭，接着怎么送？',
    text: '走到托班门口，孩子又哭起来。你还得想办法让孩子进门。跟老师一起安抚，还是多留一阵，要看今天能留下多久。',
    passages: { 0: '看北青深一度「送托」，小敏和老师在第二天入园时安抚女儿及接下来一周', 1: '看张懿《家园合作应对入托分离焦虑》情景片段一、二，商议陪三个半天、在教室探索和用勺吃饭' },
    choices: [
      ['和老师一起在门口安抚，再送她进去', 'askTeacherAfterNurseryPickup', '老师和家长一起劝了很久，孩子终于进了园。类似的早晨持续了大约一周。'],
      ['和园方商量，进教室陪三个半天', 'takeChildHomeForNurseryNap', '孩子渐渐敢在看得见你的地方探索活动室。老师鼓励孩子自己拿勺吃饭。', 'accompanyAtNursery']
    ]
  },
  askTeacherAfterNurseryPickup: {
    who: 'nurseryAfterWork',
    title: '孩子放学后有时还哭，问她又说不清',
    text: '最初半年里，女儿有时放学后显得不开心，问她又很难说清。',
    passages: { 0: '看北青深一度「家长的分离焦虑」，小敏说最初半年的观察、几次教师沟通和看照片' },
    choices: [
      ['几次找老师了解孩子在园的情况', null, '老师说在园里没发现类似情况，会多留意。平时你也通过园方发来的照片观察孩子的状态。']
    ]
  },
  takeChildHomeForNurseryNap: {
    who: 'accompanyAtNursery',
    title: '在教室陪了半天，孩子吃完午饭了',
    text: '你陪在教室的这半天，孩子开始在屋里活动，还在园里吃了午饭。',
    actionLabels: { 0: '午饭后带孩子回家睡午觉' },
    passages: { 0: '看张懿记录情景片段二的午饭、回家午睡，以及家园协作段的儿歌分享' },
    choices: [
      ['午饭后带可可回家午睡', null, '孩子那天回家睡了午觉。后来，老师把自理儿歌也发给你，家里和园里就能用同一套方式练。']
    ]
  },
  respondToDaycareRefundTerms: {
    who: 'nurseryMonitor',
    compareAfter: ['changeLocalNursery'],
    title: '停托之后，预付的托费怎么处理？',
    text: '孩子不再去原来的托班，剩下的费用却已经交了。现在得把账目和园方的说法弄清楚，再决定怎么开口要回这笔钱。',
    passages: { 0: '看新京报高女士在查看监控后提出退费、被要求签字且不能留底的段落', 1: '看人民法院报「教培退款」中小美和另外十三位家长起诉、法院合并调解的段落' },
    choices: [
      ['签下园方要求的退费协议', 'describeSignedDaycareTerms', '你签了字，园方没让你留一份协议。'],
      ['联系同班家长，一起起诉要求退费', 'settleNurseryRefundThroughMediation', '你找到十三位和你有同样问题的家长。大家一起起诉，法院把相关案件合并处理。', 'nurseryRefundMediation']
    ]
  },
  describeSignedDaycareTerms: {
    who: 'nurseryMonitor',
    chapterOpening: '长沙，高女士手里留着一份签过字的退费协议。孩子在托班受伤的经过，她看了监控也没弄清楚。现在记者来问，园方当时是怎么跟她谈退费的。',
    title: '签了协议之后，记者来了解退费经过',
    text: '你看过监控，没能弄清孩子受伤的经过。后来记者来了解这次退费。',
    passages: { 0: '看新京报高女士口述签字经过及紧接着刊出的受访者提供的协议照片' },
    choices: [
      ['向记者讲述园方要求你签字的经过', null, '记者把你签过的协议照片一并刊了出来。']
    ]
  },
  settleNurseryRefundThroughMediation: {
    who: 'nurseryRefundMediation',
    chapterOpening: '宁波，给孩子报班两个月后，机构停了班。十四位家长为退费一起起诉，推了三位代表参加法院的线上调解。',
    title: '退费谈不拢，法院组织了线上调解',
    text: '家长方派三位代表参加线上调解。商谈了几轮，机构同意按协议一次付清。',
    passages: { 0: '看人民法院报「教培退款」末段，三名代表参加、家长减少部分主张及机构于协议达成当天履行' },
    choices: [
      ['减少部分主张费用，接受当场付清的协议', null, '十四位家长签了调解协议。机构当天实际付清了协议约定的款项。']
    ]
  },
  chooseStudyAfterRetakes: {
    who: 'retakeWithRoommates',
    title: '到大三补完了课，离毕业又近了一步',
    text: '重修和没过的课已经补完。转眼就要选毕业去向，你在实习找工作和继续读下去之间犹豫。',
    passages: { 0: '看闻明帅口述中考虑毕业去向、备考八个多月以及英语差一分的段落' },
    choices: [
      ['准备报考本校研究生', 'jobAfterRetakeExam', '你备考了八个多月。出结果时，英语离报考专业的线差一分。']
    ]
  },
  jobAfterRetakeExam: {
    who: 'retakeWithRoommates',
    compareAfter: ['chooseStudyAfterRetakes'],
    title: '第一次考研失利，接着考还是转向找工作？',
    text: '快毕业时，第一次考研没有录取。眼下有两件事可以做：赶上还在招人的岗位，或者重新安排一段备考时间。',
    afterEnd: { 0: 'weighOffersAfterRetakeExam' },
    passages: { 0: '看文汇报闻明帅口述，考研落选后加入求职群、求助老师和面试的段落', 1: '看成都大学对车梦婷的访谈，决定二战、两次报考方向、在家备考及录取结果' },
    choices: [
      ['放下再考的打算，进求职群找机会', null, '老师给你推荐岗位。第一次面试就被问到为何挂了那么多科。几轮碰壁后，你把投递范围放宽，一周里参加了二三十场面试，也拿到了几份录用。'],
      ['在家备考，再报一次四川大学', null, '在家复习时容易被手机分心，你学习时把手机放在另一间屋里。第二次考试后，你考取了四川大学汉语言文字学专业硕士研究生。', 'repeatShuExam']
    ]
  },
  weighOffersAfterRetakeExam: {
    who: 'retakeWithRoommates',
    title: '考研失利后，求职有了几份录用',
    text: '早先拿到的一份录用待遇不理想，你把它留作保底。现在手里有了不同方向的机会：机械工程师、薪酬不错的芯片岗，还有一家工程单位。',
    ending: '闻明帅在毕业求职时签下了中建三局的设备管理岗。',
    passages: { 0: '看文汇报闻明帅口述中拿到多份录用、咨询老师和学长学姐，以及开头说明最后签约岗位的段落' },
    choices: [
      ['问过老师和学长学姐后，选设备管理岗', null, '你把兴趣和发展平台也算进考虑，放弃了更对口的研发岗位，最后签约中建三局。']
    ]
  },
  walkFromCloserRoom: {
    who: 'commuteMoveNear',
    title: '搬近以后，新公司离住处不到四公里',
    text: '主卧租下后，新公司的距离不到四公里。坐公交只要约十五分钟，走回去也可行。',
    passages: { 0: '看界面新闻张圆口述末尾，新单位不到四公里、上班公交十五分钟及下班走路锻炼' },
    choices: [
      ['上班坐公交，下班有时走回家', null, '你把下班的这段路当成锻炼。多付了房租，回家时也多了一种自己能安排的走法。']
    ]
  },
  findHomeForBoth: {
    who: 'commuteMoveTogether',
    compareAfter: ['moveAgainWithNewJob'],
    title: '同住后再找房，先顾通勤还是多留些空间？',
    text: '已经住在一起，下次租房还是要算两个人的上班路。要留给家里多少空间，也会影响选哪里。',
    passages: {
      0: '看狗空蓝自述「通勤五」开头，搬到石佛营附近及两人分别上班的用时',
      1: '看三联采访第 3 节末尾，添了孩子、老人帮忙后换到更远更大的住处及丽君的通勤',
    },
    choices: [
      ['一起搬到石佛营附近，兼顾双方通勤', 'busAfterFootPain', '对象骑车约二十五分钟到公司，你地铁加骑行通常要四十五分钟左右。'],
      ['到离市区更远的地方，租一套更大的房', 'getPickedUpAfterOvertime', '房子更大，房租还低了一点。你上班要先骑电动车再乘地铁，往返约一百分钟。', 'roomForChildcare']
    ]
  },
  busAfterFootPain: {
    who: 'commuteMoveTogether',
    title: '搬到石佛营后，脚疼得走不了太远',
    text: '搬到石佛营后，你因运动过量脚疼。平时那条通勤路线需要不少步行，现在得找另一条路。',
    passages: { 0: '看狗空蓝自述「通勤五」末尾，脚底不适后改坐公交，约五十五分钟且大多没有堵车' },
    choices: [
      ['改坐公交去公司', null, '公交大概五十五分钟，比平时的路线慢一点。你那段时间搭车，大多没遇到堵车。']
    ]
  },
  getPickedUpAfterOvertime: {
    who: 'roomForChildcare',
    title: '换了更大的房子，加班后离家也更远',
    text: '换到更大的房子后，老人可以一起住、搭手带孩子。你平日骑车接地铁，有时又要加班到很晚。',
    actionLabels: { 0: '加班太晚时，由伴侣接你回家' },
    passages: { 0: '看三联采访第 3 节末尾，丽君平时骑电动车接地铁，亮亮有时在她加班太晚后去接她' },
    choices: [
      ['加班太晚时，由亮亮来接', null, '平日还是骑电动车接地铁。有时加班太晚，伴侣会来接你。']
    ]
  },
  startWorkAfterOffer: {
    who: 'jobKeepSalary',
    title: '到了新单位，有培训也有项目',
    text: '你已经到了选好的新岗位。新单位有系统培训，也有机会在前期接触项目。',
    chapterOpening: '一位边上班边找过两个月工作的人，已经进了选好的新公司。入职先有系统培训，项目也可能在这时就接触到。',
    nextChapter: { 0: 'learnNewJobFromRecords' },
    passages: { 0: '看牛客原帖「Offer 的选择」末尾，作者写到新公司的系统培训和入职初期参与项目' },
    choices: [
      ['参加新公司的培训，开始做项目', null, '培训帮你摸清了工作怎么上手，入职不久，你就接触到了新项目。']
    ]
  },
  restartSearchAfterStaying: {
    who: 'jobOfferStay',
    compareAfter: ['takeNewJobOffer'],
    title: '谈过条件留下，想再找机会时从哪儿开始？',
    text: '此前手里有外部录用，和原公司谈过后决定留下。再过一段时间，当初期待的岗位发展仍没到位。',
    passages: { 0: '看牛客自述留任后的定制需求，以及八月投简历、上海面试和九月入职的段落', 1: '看 DirkNowitzkisWife 谈留任、晋升主管及隔年再收到同一经理岗的留言' },
    choices: [
      ['重新改简历投递，拿到录用再离开', 'learnNewJobFromRecords', '你通过上海一家公司的四轮面试，跟原公司谈了离职，九月实际赴上海入职。'],
      ['回头找之前给过录用的事务所', 'takeRenewedAuditOffer', '对方愿意再给你同一个经理岗，开出的薪资还比上次略高。', 'auditOfferAgain']
    ]
  },
  learnNewJobFromRecords: {
    who: 'jobOfferStay',
    compareAfter: ['restartSearchAfterStaying'],
    title: '换到新团队，怎么上手现在的工作？',
    text: '到了新团队，手里的活已经开始。你得先弄明白这组人平时怎么做，才能接上手头这件事。',
    chapterOpening: '上海一个中台组的工作记录，还留在飞书和 Git 里。刚来的人可以先翻翻以前的项目。有安排结对的团队，新人也可以先跟着带教做个小功能。',
    passages: { 0: '看牛客自述九月到上海入职后翻看组内飞书和 Git 记录，至十二月岗位被裁撤的段落', 1: '看 Negin Melina S 自述「Current job and reflections」一节，结对、小功能及半年后的独立任务' },
    choices: [
      ['翻看团队留下的飞书和 Git 记录', 'searchAfterShanghaiLayoff', '你看到了此前有组员离职的记录。入职后花时间熟悉业务，到十一月中旬已基本能独立工作。十二月，公司裁撤了这个岗位。'],
      ['在安排好的结对环节跟带教一起编程', 'askPeersAfterMentorLeaves', '你从小功能做到独立负责一个较大的功能。带教后来离职，手头还有时间紧的项目。', 'pairedDeveloper']
    ]
  },
  searchAfterShanghaiLayoff: {
    who: 'jobOfferStay',
    title: '刚熟悉手上的工作，中台组要缩减了',
    text: '十二月初，你被告知中台组缩减，这个岗位要撤掉。刚熟悉的工作突然断了，接下来要再找一份。',
    passages: { 0: '看牛客作者十二月被裁后开始求职的段落，以及同一作者的更新中三月底在广州入职的记录' },
    choices: [
      ['当天开始准备简历，随后投递找工作', null, '你持续投递。一家广州游戏公司的负责人看到你的简历后给了你面试机会。三月底，你入职做全栈开发。']
    ]
  },
  askPeersAfterMentorLeaves: {
    who: 'pairedDeveloper',
    title: '带教走了，还有卡着的项目要交',
    text: '没有固定带教之后，你还得推进项目。团队有前端讨论群，其他开发同事也能一起看问题。',
    passages: { 0: '看 Negin Melina S 自述「Creating your own mentorship」，带教离职后在群里提问、结对和看同事代码的段落' },
    choices: [
      ['先在前端群提问，卡得太久就找同事结对', null, '你继续通过同事的代码审查和结对工作获得反馈，也开始花更多时间弄清别人怎么实现类似功能。']
    ]
  },
  takeRenewedAuditOffer: {
    who: 'auditOfferAgain',
    title: '第一次推掉的经理岗，又发来了录用',
    text: '上次你接受加薪和奖金后留在原事务所。隔年升到了主管，这次另一家事务所又给了你经理岗录用。',
    passages: { 0: '看 DirkNowitzkisWife 留言后半，同一经理岗隔年提高报价及本人最终接受' },
    choices: [
      ['接受这次录用，转去那家事务所', null, '第一次推掉后大约过了一年，你实际接下了同一个经理岗。']
    ]
  },
  grandparentChangesCity: {
    who: 'duChildcare',
    title: '外婆帮了半个月，还得回湖北照看养鸡场',
    text: '外婆这次来长沙是救急，还得回湖北照管家里的养鸡场。这次帮忙很难在长沙长期继续。',
    passages: { 0: '看三湘都市报开头杜红讲母亲从湖北来帮忙半个月、带孩子回湖北及每月探望的段落' },
    choices: [
      ['一家人商量，让外婆带孩子回湖北', null, '外婆回去兼顾孩子和鸡场。你留在长沙上班，大约每个月回湖北看一次孩子。']
    ]
  },
  interviewAfterChildcare: {
    who: 'niniChildcare',
    title: '孩子满两岁，婆婆来暂住帮忙',
    text: '孩子没小时候那么难带了，婆婆到家里暂住帮忙。你仍想回到一份稳定的工作。',
    chapterOpening: '孩子满两岁了。婆婆到家里暂住，白天能帮你照看，你终于有时间去面试。\n你以前做运营，在家带孩子时也接过线上兼职。现在想找一份能稳定做下去的工作。',
    nextChapter: { 0: 'acceptAgencyJobAfterChildcare' },
    passages: { 0: '看燃财经「27岁重回职场」末段，妮妮说孩子两岁、婆婆暂住和重新面试的经历' },
    choices: [
      ['和家里谈妥，重新开始面试', null, '你在求职时遇到岗位要从低职级重新开始的问题，有招聘方不认可带娃期间的兼职经历。']
    ]
  },
  acceptAgencyJobAfterChildcare: {
    who: 'cornChildcareReturn',
    title: '回老家带娃后找工作，有家公司急着招人',
    text: '你原来在北京做甲方市场，回老家带孩子后重新求职。面了近两个月，这家急着招人的公司给了你机会。',
    chapterOpening: '回老家带孩子前，玉米在北京做甲方市场。她在老家面了近两个月，眼下遇到一家急着招人的公司。',
    passages: { 0: '看燃财经「全职在家两年，连办公软件怎么用都忘了」一节中玉米讲在老家面试近两个月、入职和后来的调岗' },
    choices: [
      ['接下录用，从新工作重新开始', null, '入职后你才发现新公司是乙方，过去在甲方做市场的经验没能直接用上。一开始很不适应，公司后来给你调过岗。受访时你已在那里工作近两年。']
    ]
  },
  sitLinearAlgebraExams: {
    who: 'replayRetake',
    title: '靠录像补课，这学期的考试还是照常',
    text: '每周你把两次课的录像补完，再按讲义做一遍习题。之后还是要参加学校组织的考试。',
    passages: { 0: '看「比卡比卡」的线代评课末行，期中排名、期末卷面和总评绩点' },
    choices: [
      ['参加期中和期末考试', null, '期末卷面出了九十多分。总评出来时，这门课的绩点是 4.3。']
    ]
  },
  lookForWorkInShanghai: {
    who: 'jobFirstQuit',
    compareAfter: ['budgetAfterFirstQuit'],
    title: '先辞了职，下一份工作去哪里找？',
    text: '上一份工作已经结束，简历又要投出去了。你得决定把面试排在哪儿，以及等录用的日子在哪里过。',
    passages: { 0: '看时代周报陈乐自述，第一次从杭州服装电商公司离职、想去上海找工作', 1: '看半岛新闻许苏韩自述「裸辞：我想去流浪」，第一次离职及应聘本地美食号' },
    choices: [
      ['到上海找下一份工作', 'interviewWeekForShanghai', '离开杭州以后，你把求职目标放在上海，想找到更有挑战性的工作。'],
      ['在家乡惠州，应聘本地美食生活公众号', 'growIntoFoodPlanning', '你进了惠州的美食生活公众号，先从美食小编做起。', 'hometownFoodEditor']
    ]
  },
  interviewWeekForShanghai: {
    who: 'jobFirstQuit',
    title: '靠积蓄过了段日子，你把眼光放到上海',
    text: '辞职后的日子靠积蓄撑着。后来回看前几次求职时，你提到了把面试集中在一周的做法。',
    actionLabels: { 0: '把上海的面试集中在一周' },
    passages: { 0: '看陈乐自述，2021 年初次离职到上海再就业，以及回顾早期两次集中面试一周的段落' },
    choices: [
      ['集中一周面试，找到上海的工作', null, '从 2021 年第一次辞职起算，你休息了将近四个月，在上海重新找到一份工作。']
    ]
  },
  growIntoFoodPlanning: {
    who: 'hometownFoodEditor',
    compareAfter: ['lookForWorkInShanghai'],
    title: '做过本地美食编辑后，下一步怎么走？',
    text: '本地的稿子已经写过一阵，你也知道怎样把一家店讲给读者听。下一步是改变手里做的事，还是去新的地方接着做内容？',
    passages: { 0: '看半岛新闻许苏韩自述在本地美食公众号做两年及从小编转做策划的段落', 1: '看看客 inSight 拍拍自述第二节，去北京美食号、参与粉丝活动以及疫情后的去向' },
    choices: [
      ['从美食小编做到内容策划', 'takeMediaRoleInHuizhou', '你在本地美食公众号做了两年，从写稿做到内容策划。后来这个号开始走下坡路。'],
      ['去北京的美食大号继续做内容', 'returnToLocalNewsroom', '你去了一个有数百万粉丝的美食号，和同事一起做过带美食主题的粉丝活动。后来疫情打断了这段工作。', 'foodEditorToBeijing']
    ]
  },
  takeMediaRoleInHuizhou: {
    who: 'hometownFoodEditor',
    title: '原来的公众号走下坡路，惠州还有媒介岗位',
    text: '你第二次辞职，空窗大半年。之后惠州还有商业综合体的媒介宣传岗位。',
    passages: { 0: '看半岛新闻许苏韩自述，第二次辞职后空窗大半年、入职商业综合体做媒介宣传的段落' },
    choices: [
      ['去惠州的商业综合体做媒介宣传', null, '你实际入职做媒介宣传，后来升到了高级主管。']
    ]
  },
  returnToLocalNewsroom: {
    who: 'foodEditorToBeijing',
    title: '从北京回了家乡，本地餐馆陆续复业',
    text: '你在北京做了一年美食内容。回到家乡时，本地餐馆陆续恢复营业，需要有人做推广。',
    passages: { 0: '看看客 inSight 拍拍自述第三节开头，二〇二〇年回到家乡报社及当地菜馆联系推广' },
    choices: [
      ['加入家乡报社的新媒体部', 'writePromotionForLocalRestaurant', '你在报社继续做美食编辑，自己负责这个部门的工作。重新开门的本地菜馆也来联系你。']
    ]
  },
  writePromotionForLocalRestaurant: {
    who: 'foodEditorToBeijing',
    title: '歇了两个多月，本地菜馆重新开张',
    text: '一家菜馆歇业了两个多月。老板想让更多人知道重新开门的消息，自己定好了套餐。',
    passages: { 0: '看看客 inSight 拍拍自述第三节的本地菜馆推广段，老板定套餐与发稿后卖出五百份' },
    choices: [
      ['给本地菜馆发一篇套餐推广推文', null, '推文发出去以后，餐馆卖出了五百份套餐。']
    ]
  },
  widenFreelanceJobSearch: {
    who: 'freelanceGap',
    title: '写稿大半年，有的月份只挣两千',
    text: '有一个月稿费过万，接下来一个月只拿到两千。你在想怎么重新找到一份稳定的工作。',
    passages: { 0: '看三联生活周刊采访李耳稿费从过万跌到两千及扩大求职范围的段落' },
    choices: [
      ['把求职范围从青岛扩大到北京', null, '你继续找，后来在扩大后的求职范围里找到了工作。采访未交代公司和岗位。']
    ]
  },
  rebuildEastCommute: {
    who: 'commuteStayEast',
    title: '起点还是同一间合租房，工作地点换了',
    text: '起点仍是东五环附近的合租房。旧的地铁换乘路线是去上一家公司的，现在得重新接上新地点。',
    passages: { 0: '看界面新闻小周口述末尾，换公司但没搬家，改用共享单车接地铁六号线、八号线再转公交' },
    choices: [
      ['骑共享单车接地铁，换线后再转公交', null, '先到 6 号线，再换 8 号线，之后还要坐一段公交。换工作后单程仍在一个小时以上。']
    ]
  },
  shareSongjiangCar: {
    who: 'commuteSongjiang',
    compareAfter: ['commuteAfterJobChange'],
    title: '和伴侣住到松江后，上班一起开车还是各走各的？',
    text: '住下来以后，工作地点决定了每天怎么出门。双方公司离得近可以同行，也有人靠地铁去市区上班。',
    passages: {
      0: '看南方周末金萱口述后半，第二份工作地点离丈夫的公司很近，两人一起开车通勤',
      1: '看新闻晨报顾筝原报第 7 版后半，艾猛介绍从泗泾到陆家嘴的日常通勤。'
    },
    choices: [
      ['和丈夫一起开车通勤', 'takeNextJobNearJingan', '你和丈夫的公司离得近，平日可以一起开车。之后你又遇到了一次换工作的机会。'],
      ['平日从泗泾坐 9 号线，再换乘去陆家嘴', 'rerouteAfterSijingClosure', '地铁通勤要一个多小时。一个早晨，没出门就收到同事的消息，常坐的区段因结冰停运。', 'sijingMetro']
    ]
  },
  takeNextJobNearJingan: {
    who: 'commuteSongjiang',
    compareAfter: ['shareSongjiangCar'],
    title: '已经走过长通勤，下一份工作选在哪里？',
    text: '继续往市区找工作，可能有更高的收入。把工作找回离家近的地方，生活和上班的安排也会变。',
    passages: {
      0: '看南方周末金萱口述后半，换到静安寺附近的第三家公司及薪资、通勤时间的变化',
      1: '看南方周末采访转载中汪家昊多次面试金山公司，到二〇二〇年结婚时决定回去',
    },
    choices: [
      ['跳到静安寺附近的第三家公司', 'buyInSongjiangAndReturnOnWeekends', '月薪涨到一万多，单程通勤约一小时。你说七点半起床仍来得及，比从金山出远门时宽松。'],
      ['把求职地点放回金山，去面试本地公司', 'liveWithSpouseInJinshan', '你面过不少金山的公司。到 2020 年结婚时，你终于决定把工作和住处一起搬回金山。', 'workInJinshanAgain']
    ]
  },
  buyInSongjiangAndReturnOnWeekends: {
    who: 'commuteSongjiang',
    title: '夫妻在市区上班，孩子也要上学',
    text: '夫妻俩原来在松江租房。两个人上班和孩子上学的安排，都要在安家时一起考虑。',
    passages: { 0: '看南方周末金萱段落末尾，夫妻为了上班和孩子上学在松江买房，平日与周末分开安排' },
    choices: [
      ['在松江买房过工作日，周末再回金山', null, '工作日孩子留在金山，由父母照看。到了周末，夫妻俩也回金山生活。']
    ]
  },
  liveWithSpouseInJinshan: {
    who: 'workInJinshanAgain',
    title: '在市区换过几份工作，这次到了金山',
    text: '以前在市区换过几份工作，时而住在公司附近，时而回朱泾镇的家。现在可以和妻子在金山同住。',
    passages: { 0: '看南方周末采访转载中汪家昊结婚回金山与妻子同住，单程半小时与到手工资的段落' },
    choices: [
      ['回金山和妻子同住，从家出发上班', null, '通勤缩到单程约半小时，也不必再在市区租房。每月到手约六千元，比在市区挣得最多时少一些。']
    ]
  },
  rerouteAfterSijingClosure: {
    who: 'sijingMetro',
    compareAfter: ['shareSongjiangCar'],
    title: '常坐的 9 号线停运，等叫车还是马上改线？',
    text: '早上，9 号线有一段因为结冰停了。平时的路走不通，叫车软件上也已经排起队。',
    chapterOpening: '上海松江的早高峰，9 号线有一段因为结冰停了。叫车软件上已经排起队，平时的路走不通，去公司的路线得重新想。',
    passages: {
      0: '看新闻晨报顾筝原报第 7 版前段，艾猛看到叫车队伍后改去徐泾东。',
      1: '看新闻晨报顾筝原报第 7 版开头，洞泾同事提醒艾猛后自己等车。'
    },
    choices: [
      ['请丈夫开车送到徐泾东站，改乘 2 号线', 'boardLineTwoAtXujing', '叫车软件上已经有上百人在排队。你改去另一条线，丈夫趁早把你送到了徐泾东站。'],
      ['先继续等网约车', 'driveAfterDongjingWait', '你等了一个小时也没叫到车。早高峰还没过去，只好再想办法。', 'dongjingDriver']
    ]
  },
  boardLineTwoAtXujing: {
    who: 'sijingMetro',
    title: '丈夫送你到徐泾东，2 号线还在运营',
    text: '丈夫把你送到站后回家了。这一站能坐上仍在运营的 2 号线。',
    passages: { 0: '看新闻晨报顾筝原报第 7 版前段，艾猛换乘 2 号线准时到公司。' },
    choices: [
      ['进站乘 2 号线去公司', null, '你那天准时到了公司。丈夫送完你回家时，对向进城的车已经堵得很慢。']
    ]
  },
  driveAfterDongjingWait: {
    who: 'dongjingDriver',
    title: '在洞泾等了一小时，车还是没叫到',
    text: '网约车一直没叫到，你手头还有车可以自己开。',
    passages: { 0: '看新闻晨报顾筝原报第 7 版开头，洞泾同事等不到车、自驾到公司的段落。' },
    choices: [
      ['自己开车去上班', null, '你一路遇到拥堵，到公司的时候已经是十一点多。']
    ]
  },
  learnFromCareVisits: {
    who: 'sharedCareHome',
    title: '家里有了护工，有些照护细节还是拿不准',
    text: '家里已经合买护工服务，保险公司的人每月还会上门回访。你平时也会遇到自己拿不准的护理细节。',
    passages: { 0: '看成都全搜索采访中陈江华谈每月回访和在家获得护理指导的段落' },
    passageSources: { 0: 'https://www.sohu.com/a/242039695_120237' },
    choices: [
      ['跟上门回访人员学护理方法', null, '陈江华说，家里雇到护工后，回访人员还会给她一些护理指导。']
    ]
  },
  arrangeHomeDoctorVisit: {
    who: 'careVisitTeam',
    title: '母亲又到了换胃管的时候',
    text: '以前轮到更换时，兄妹得背母亲下楼去医院。这个家庭已经开始用定点医疗团队的上门服务。',
    passages: { 0: '看人民日报「专人照料减负担」中赵红预约、两名护理员和医生上门的现场记录' },
    choices: [
      ['约护理员和巡诊医生一起上门', null, '两名护理员和巡诊医生实际来到家中。这次的检查与换胃管都在家里完成。']
    ]
  },
  visitMotherAtCenter: {
    who: 'sharedCareCenter',
    compareAfter: ['moveIntoCareCenter'],
    title: '家人住进机构后，怎样继续见面？',
    text: '机构接手了日常照料。家里人还想常来看看，机构离家或单位远不远，影响探望能怎么安排。',
    passages: { 0: '看 2023 年 10 月 25 日《重庆日报》原版「就近探望 家属不再苦苦支撑」开头的游戏现场', 1: '看朱玲自述《转向社区养老院》中三处实地考察、预订、手续和搬迁' },
    passageSources: { 0: 'https://epaper.cqrb.cn/cqrb/2023-10/25/011/cqrb20231025011.pdf' },
    choices: [
      ['去专区探望，陪母亲做游戏', 'keepNearbyCareVisits', '重庆日报记者到访时，看到儿子来探望，并和母亲一起做活动。'],
      ['重新考察，给父母换到更方便探望的社区养老院', 'visitAfterCloserCareMove', '你和弟弟看了三个社区院点，预订了亚运村那家的两个床位。家里办完手续，弟弟开车把父母接回北京。', 'closerCareHome']
    ]
  },
  keepNearbyCareVisits: {
    who: 'sharedCareCenter',
    title: '专区离三个人都不远，费用还得按月分摊',
    text: '专区离三个子女的单位都不远，母亲有活动可以参加。每月三千多元的费用需要一家人分担。',
    passages: { 0: '看 2024 年 1 月刊载的《失能失智老人照护困局怎么破》，刘荣忠说三人分摊、单位离得近及母亲入住后的活动' },
    choices: [
      ['三人继续分摊费用，留在原专区', null, '到 2024 年 1 月，母亲还住在专区里。费用三个人分担得起，平日也方便过去看她。']
    ]
  },
  visitAfterCloserCareMove: {
    who: 'closerCareHome',
    compareAfter: ['visitMotherAtCenter'],
    title: '长辈刚住进新机构，家里怎么帮着适应？',
    text: '长辈刚住进新的照护机构，屋子和天天见的人都不一样了。家里要想一想，哪件事现在最需要有人去搭一把手。',
    passages: { 0: '看朱玲自述《转向社区养老院》「福利改善」开头，弟弟第一周每天探望和父母的反应', 1: '看世界日报家属自述，母亲转入较近的疗养院、家属开会及制作小册子的段落' },
    choices: [
      ['弟弟在入住第一周每天来一趟', 'visitFatherAfterCareIncident', '母亲见到弟弟就靠上去，父亲知道儿子来了方便，也渐渐放宽了心。'],
      ['参加院方会议，把联系和照护安排整理给家人', 'raiseMealConcernAtCareCenter', '你把各岗位联系人、照护时间等做成小册子分给家人。母亲刚住下时还不习惯那里的饭菜。', 'familyCareBriefing']
    ]
  },
  visitFatherAfterCareIncident: {
    who: 'closerCareHome',
    title: '母亲误入别人的房间，父亲也没睡好',
    text: '四月九日，母亲误入别人的房间，和护理员起了冲突。你赶到院里了解情况，父亲也因为担忧没睡好。',
    passages: { 0: '看朱玲自述《转向社区养老院》「福利改善」中 4 月 9 日从了解母亲情况到去父亲房间的段落' },
    choices: [
      ['去父亲房间，跟他当面说说照护近况', null, '你跟父亲聊起医生、护理团队和母亲的近况。同行的邻居也问起养老院，父亲说在这里住得舒服，最后笑着和你道别。']
    ]
  },
  raiseMealConcernAtCareCenter: {
    who: 'familyCareBriefing',
    title: '新院的饭菜偏咸，母亲吃不惯',
    text: '家人发现中餐和晚餐偏咸，院方会议上家人已经见过负责餐食的营养师。',
    passages: { 0: '看世界日报家属自述中院方营养师答应改菜单，以及母亲入院约一周后逐渐适应生活的段落' },
    choices: [
      ['和营养师说明母亲的饮食需要', null, '营养师答应单独调整成低盐菜单。入院约一周后，母亲渐渐适应了院里的作息。']
    ]
  },
  askForHomeCareWorker: {
    who: 'careKeepRotation',
    title: '姐妹仍每周轮班，母亲没接受另租房的安排',
    text: '你和妹妹仍每周交班。两人想过再找一处房子，请人长期照料，但母亲没有接受租房的设想。',
    passages: { 0: '看偶尔治愈采访中李健提议在小区租一居室、寻找全职护工和兄妹继续按周轮照的段落' },
    choices: [
      ['打听有没有愿意长期上门照护的护工', null, '聊到需要长期照料失能失智的老人，问过的人不愿接。你和妹妹还是每周轮换。']
    ]
  },
  replaceCitySitter: {
    who: 'cityChildcare',
    compareAfter: ['quitForChild'],
    title: '请来的人照护不合适，白天谁接手？',
    text: '你已经在上班，白天原本交给请来的人照料。发现看护出了问题，辞退之后得马上有人接班。',
    passages: { 0: '看北京晚报「入托难」，徐婷观察两个月后辞退育儿嫂、送隔壁单元托儿所', 1: '看三湘都市报杜红的采访开头，摄像头里发现照看人不在、当天辞退及母亲来救急' },
    choices: [
      ['辞退育儿嫂，送去隔壁单元的日托', 'changeLocalNursery', '接送近了，每月费用从五千八变成三千。过了一阵，你开始担心日托的清洁情况。'],
      ['辞掉请来的人，让外婆从湖北来救急', 'grandparentChangesCity', '外婆到长沙帮带了半个月，但湖北还有家里的养鸡场要照管。', 'duChildcare']
    ]
  },
  changeLocalNursery: {
    who: 'cityChildcare',
    compareAfter: ['replaceCitySitter'],
    title: '已经送了日托，发现照护问题先做什么？',
    text: '孩子在托班已经待了一段时间。接送安排得过来，可每天送过去时，你开始不那么放心了。',
    passages: { 0: '看北京晚报「入托难」，徐婷从隔壁日托换到底商托育并在窗外观察的段落', 1: '看新京报采访中高女士在前台查看监控、未能弄清经过的段落' },
    choices: [
      ['换到小区底商的托育中心', 'tryOfficeNursery', '新地方每天做消毒，入托也量体温。后来你隔着窗看到二十多个孩子一起看动画片，现场的人手有限。'],
      ['先到园查看监控，弄清孩子受伤的情况', 'respondToDaycareRefundTerms', '你在前台看了很久，监控有死角，没能查明经过。你提出退费，园方拿出一份协议。', 'nurseryMonitor']
    ]
  },
  tryOfficeNursery: {
    who: 'cityChildcare',
    title: '附近的日托不合适，同事提到写字楼里的日托',
    text: '这一家用了约四个月。同事说你工作的写字楼里就有日托，早晚接送能和上下班放在一起。',
    passages: { 0: '看北京晚报「入托难」末段，徐婷换到办公楼日托、交半年托费和通勤的口述' },
    choices: [
      ['换到公司同一栋楼的日托', null, '你按每月六千元交了半年。接送能跟工作排在一起，但孩子要跟你挤早晚高峰，户外活动也受场地限制。']
    ]
  },
  retakeMorning: {
    who: 'repeatStudent',
    compareAfter: ['retakeClasses', 'collegeChange'],
    title: '平时的专业课还要上，几门重修怎样一起补？',
    text: '留在原校读，没过的课和必修课一起压到了课表上。你得在白天腾出能补课的时间。',
    passages: {
      0: '看中国青年网采访中何颖说每天六点半提前进教室、分别放课本和课前自习',
      1: '看闻明帅自述起初挂科、大二在室友帮助下重修并于大三补完的段落',
    },
    choices: [
      ['六点半到校内教室，准备完上午的课就自习', 'coordinateClashingRetakes', '你先放好上午两组课要用的课本，利用开课前的时间自习。白天碰上两门课同一时段，还是得另找办法。'],
      ['借助室友帮忙，边上专业课边重修旧课', 'chooseStudyAfterRetakes', '到了大二，你一边通过其他专业课，一边回头重修大一没过的课，到大三终于补完。', 'retakeWithRoommates']
    ]
  },
  handInPhysicsWork: {
    who: 'physicsRetake',
    compareAfter: ['retakeClasses'],
    title: '重修课跟不了堂，这学期怎么补？',
    text: '两门课撞在同一个时段，没法跟班听，但这一门还是要考。离期末越来越近了。',
    passages: {
      0: '看《人物》采访中付云皓考前补交物理作业及出分的段落，另看本人回应中的成绩说明',
      1: '看「比卡比卡」的 2022 春线代评课，重修撞课后周五补录像和做讲义习题',
    },
    choices: [
      ['考试前去找老师，把作业补交', 'askForPhysicsPaper', '重修得了五十多分，还是没过。成绩出了以后，你想知道自己具体错在了哪里。'],
      ['把每周五空出来，补看两堂录像，再做讲义习题', 'sitLinearAlgebraExams', '你把没能听到的课集中到周五补上，按讲义走一遍习题，之后还要照常参加考试。', 'replayRetake']
    ]
  },
  askForPhysicsPaper: {
    who: 'physicsRetake',
    title: '重修成绩还是没过，任课老师就在马路对面',
    text: '暑假到了，你仍想弄清楚这次考试的情况。任课老师的办公室在马路另一边的物理学院。',
    passages: { 0: '看《人物》采访中付云皓大二结束后到物理学院找老师的一段，以及本人回应中对看试卷的说明' },
    choices: [
      ['到物理学院找任课老师', null, '你一连几天去找老师，始终没再见到他，也没有看到试卷。']
    ]
  },
  leaveOrSearch: {
    who: 'jobFirstQuit',
    title: '想换第一份工作，先辞还是先找？',
    text: '你还在做第一份工作。想换个有发展空间的岗位，手里却还没有下一家的录用通知。',
    chapterOpening: '杭州的服装电商公司里，一位做了快两年的员工在考虑换工作。手里有几万元积蓄，还没有下一家的录用通知。\n留着工资去面试，或者先辞出来，都要重新安排这段日子。',
    passages: { 0: '看时代周报陈乐回忆 2021 年第一份工作与离职后的开支', 1: '看牛客原帖「跳槽原因」末尾与「跳槽过程」开头，作者第八个月的考虑和在职求职决定' },
    choices: [
      ['先辞职，给自己留出一段时间', 'budgetAfterFirstQuit', '你离开了杭州的公司。时间多出来了，工资却停了，几个月的开支要从积蓄里出。'],
      ['先维持现岗位，边上班边找', 'organizeInWorkSearch', '你继续上班，也开始准备面试。手头项目依旧忙，不同方向的岗位和面试得另外排进日程。', 'jobKeepSalary']
    ]
  },
  budgetAfterFirstQuit: {
    who: 'jobFirstQuit',
    compareAfter: ['leaveOrSearch'],
    title: '工资停了，空窗期的开支怎么撑？',
    text: '你主动结束了上一份工作，还没有下一份固定工资。接下来有房租和生活费，求职又要时间。',
    passages: { 0: '看澎湃采访陈乐谈离开杭州第一份工作后到书店学习、给每日开支设上限的段落', 1: '看三联生活周刊采访李耳在青岛不续约、朋友帮忙接到写稿及稿费变化的段落' },
    choices: [
      ['给自己排学习日程，把每天开支压下来', 'lookForWorkInShanghai', '你起早到书店学习，给日常开支设了很紧的上限。日子先靠积蓄撑住。'],
      ['请朋友介绍线上兼职，先靠写稿补收入', 'widenFreelanceJobSearch', '写稿做了大半年，收入时高时低。一个月稿费跌到两千之后，你开始重新考虑要不要靠接稿过下去。', 'freelanceGap']
    ]
  },
  organizeInWorkSearch: {
    who: 'jobKeepSalary',
    title: '接下来的两个月，你边上班边准备面试',
    text: '你从原有经历出发选了几个岗位方向，也有些岗位只想先摸清面试要求。投递的简历和面试轮次越来越多。',
    passages: { 0: '看牛客原帖「跳槽过程」的选岗及面试两段，改写简历、记录轮次及取得录用' },
    choices: [
      ['改写各方向的简历，用表格跟进面试', 'takeNewJobOffer', '你记下每轮的问题，提前向联系人确认面试官的职位。工作和面试并行约两个月，你拿到了几份录用。']
    ]
  },
  takeNewJobOffer: {
    who: 'jobKeepSalary',
    compareAfter: ['organizeInWorkSearch'],
    title: '在职求职拿到录用，接下来去还是留？',
    text: '求职时你一直保留原工作，现在手里有了外部录用。',
    passages: { 0: '看蜗牛努力往上爬的牛客帖「Offer 的选择」，列出比较标准、决定及实际入职', 1: '看另一篇牛客自述中三月请假面试、拿到外部录用后和原公司负责人谈工作内容的段落' },
    choices: [
      ['按工作内容、薪资与长期发展选定一家', 'startWorkAfterOffer', '你接受了最想去的那家公司的录用，实际换到了新岗位。'],
      ['拿录用去和原公司谈工作内容，谈完先留下', 'restartSearchAfterStaying', '负责人答应给你更多产品机会，你婉拒了外部录用。几个月下来，手头仍以定制需求为主。', 'jobOfferStay']
    ]
  },
  commuteKeepOrMove: {
    who: 'commuteMoveNear',
    title: '上班路太长，换住处还是换走法？',
    text: '想省房租，住处就离公司远，早上要换好几段交通。要少花钱，还是少在路上耗一段？',
    chapterOpening: '北京昌平，一位租客住在合租房，上下班来回要两个半小时。靠近公司有间更小的房，每月要多花七百元。\n搬近一些，还是留在便宜的住处，先从交通上想办法？',
    passages: {
      0: '看界面新闻第 3 位受访者张圆讲搬到海淀、房租由一千一涨到一千八以及一趟公交上班',
      1: '看界面新闻第 4 位受访者小周讲在东五环合租、望京房租偏高，以及冬天坐十元电三轮去地铁站',
    },
    choices: [
      ['多付一笔房租，搬近公司', 'moveAgainWithNewJob', '你从昌平搬去了海淀。房间更小，月租从一千一到一千八，上班只要坐一趟公交。'],
      ['保留合租住处，先换去地铁站的交通', 'commuteAfterJobChange', '望京附近房租太高，你继续住在东五环附近。冬天共享单车少了，你改付十元坐电三轮接地铁，上班路还是要一个多小时。', 'commuteStayEast']
    ]
  },
  moveAgainWithNewJob: {
    who: 'commuteMoveNear',
    compareAfter: ['commuteKeepOrMove'],
    title: '已经搬近公司一次，下一间房还要选在公司附近吗？',
    text: '你已经有过一段住在公司附近的日子。生活安排又变了，重新找住处时，短通勤还是唯一标准吗？',
    chapterOpening: '北京，一位租客换了工作，收入涨了，想在新公司附近换间大一些的主卧。也有人已经住得离公司很近，重新找房是想和伴侣住到一起。',
    passages: {
      0: '看界面新闻张圆口述末尾，换工作后收入增加、换租三千一百元主卧及离新公司不到四公里',
      1: '看狗空蓝自述「通勤四」，离开光熙门附近的房子，搬到传媒大学附近与伴侣同住',
    },
    choices: [
      ['提高租金预算，换到大一点的主卧', 'walkFromCloserRoom', '你继续选在离公司不远的地方，新房间每月三千一。'],
      ['搬去和伴侣同住，接受上班路变长', 'findHomeForBoth', '你离开了离公司约二十分钟的房子，搬到伴侣住的小区。你的通勤回到约一小时。', 'commuteMoveTogether']
    ]
  },
  commuteAfterJobChange: {
    who: 'commuteStayEast',
    compareAfter: ['commuteKeepOrMove'],
    title: '换工作时，要连住处一起换掉吗？',
    text: '前一份工作已经走过一段长通勤，之前靠换乘把路撑下来。现在工作要变，住处、租金和上班路线又要一起算。',
    passages: {
      0: '看界面新闻小周口述末尾，所在公司欠薪两个月、换到区块链创业公司但没搬家',
      1: '看南方周末金萱口述后半，从金山开往市区的通勤结束、辞职后和丈夫搬到松江租房',
    },
    choices: [
      ['接受新工作，继续住在原处', 'rebuildEastCommute', '工资比原先高，合租的起点保留下来。去新公司的路要重新排。'],
      ['辞职后和伴侣搬去更靠近市区的松江租房', 'shareSongjiangCar', '你离开了住了多年的金山区。之后靠之前的经历找到第二份工作，地点离丈夫公司很近。', 'commuteSongjiang']
    ]
  },
  rehabAfterStroke: {
    who: 'rehab',
    title: '中风后，父亲原先练出来的进展又退了回去',
    text: '你背父亲上下楼去做康复已有多年。他一度能稍微挪动左边的身体，中风后这项进展又退了回去。',
    passages: { 0: '看广州日报赵亮陪父亲康复的后段，中风后进展回退、康复师调整训练及受访前变化' },
    choices: [
      ['继续陪父亲做康复，让康复师调整训练', null, '康复师增加了坐位和翻身训练。到受访前，父亲的右侧身体开始能挪动，并能借助助行器下床。']
    ]
  },
  siblingsNeedHelp: {
    who: 'sharedCareHome',
    title: '轮班照护母亲快撑不住了，怎么找外援？',
    text: '兄弟姐妹已经在轮班。母亲仍需要持续照料，大家在各自上班的日子里也得抽出时间。\n要是再找帮手，先得弄明白家附近能用什么服务，家里又能负担多少。',
    chapterOpening: '成都，一位母亲脑梗后卧床，四兄妹已经轮了近两年的班。母亲每天还是需要有人照料，几个人也有各自的工作。\n请人来家里，还是到附近找能照护的地方，要看当地能用什么服务，也要看家里能负担多少。',
    passages: { 0: '看成都晚报「方式」中陈江华兄妹咨询居家照护待遇、工作人员上门评估', 1: '看重庆日报「陪护失能老人 家属不堪重负」中刘荣忠三兄妹轮照、走失与问询，以及 2023 年原报的实地考察' },
    choices: [
      ['去办理点了解长照险，申请居家照护支持', 'hireSharedCareAide', '工作人员来家评估，确认可以领取当时的照护待遇。家里可以把这笔钱用于居家照护，但还要一起补足护工费。'],
      ['咨询能照护认知障碍老人的机构', 'moveIntoCareCenter', '几家问下来，有的离得远，有的交不起。后来兄妹又去考察了双福街道的认知障碍照护专区。', 'sharedCareCenter']
    ]
  },
  hireSharedCareAide: {
    who: 'sharedCareHome',
    compareAfter: ['siblingsNeedHelp'],
    title: '长护险办下来后，家里怎么接到照护？',
    text: '兄妹原先轮班照顾卧床的母亲，上门评估后有了照护支持。两地当年的待遇方式不同。',
    passages: { 0: '看成都晚报陈江华段，2018 年首笔待遇到账和四兄妹补足每月护工费', 1: '看人民日报「专人照料减负担」中赵红介绍评估、公示、第一次上门及每月服务次数' },
    choices: [
      ['四兄妹补上余款，请护工到家里', 'learnFromCareVisits', '家里用当时每月一千四百多元的待遇，加上兄妹共同出的钱，实际请到了居家护工。'],
      ['用定点机构的专业人员上门照护', 'arrangeHomeDoctorVisit', '公示结束后的第二天，护理员就上门了。这个家庭当时每月有十次护理和一次巡诊。', 'careVisitTeam']
    ]
  },
  moveIntoCareCenter: {
    who: 'sharedCareCenter',
    compareAfter: ['siblingsNeedHelp'],
    title: '已经看过几家机构，母亲搬进去吗？',
    text: '兄妹已经轮班，也看过照护认知障碍老人的机构。现在要看收费、照护和家人探望的条件能不能接上。',
    passages: { 0: '看重庆日报双福照护专区段，刘荣忠谈入住、活动和三个子女探望', 1: '看偶尔治愈对李健的采访，兄妹按周轮照、实际看养老院及获知费用的段落' },
    choices: [
      ['三人分摊费用，送母亲入住照护专区', 'visitMotherAtCenter', '母亲入住后开始参加集体活动。新地点离三人工作的地方不远，家人能接着到专区探望。'],
      ['先不入住，继续和妹妹每周轮流接回家', 'askForHomeCareWorker', '兄妹继续一周一轮。轮到你时，母亲身边仍得有人。为了能隔周上班，你申请调离了原来的一线岗位。', 'careKeepRotation']
    ]
  },
  prepareRetakes: {
    who: 'retakeTalk',
    title: '补考只过了几门，该从哪开始补？',
    guidedTitle: '补考只过了几门，从重修开始补',
    text: '大一有几门英语和高数没过，之后还碰上专业课挂科。补考没有解决所有问题，室友手边有能借的复习资料。',
    chapterOpening: '一名学生的大一成绩单上，英语和高数还有几门没补过，后来又有专业课挂了。室友手边有复习资料，可以先借来，一门一门补。',
    passages: { 0: '看听风轩主回忆各年挂科和重修、借室友复习资料的段落' },
    choices: [
      ['逐门重修，借室友的资料复习', 'explainRetake', '你开始一门门补，有些课要重修两次。到了大四，机试又有一道没过去的关。']
    ]
  },
  explainRetake: {
    who: 'retakeTalk',
    title: 'Java 重修机试没考好，怎么向老师说明？',
    guidedTitle: '机试没考好，找老师说明情况',
    text: '这次机试只有 32 分。平时做过的题在平台后台有记录，你也能把自己当时的解题思路讲出来。',
    passages: { 0: '看听风轩主回忆 Java 机试 32 分后向老师讲解思路、说明后台记录及两门成绩的段落' },
    choices: [
      ['去见老师，讲解题思路和做题记录', null, '成绩出来了，Java 和实验课都是 61 分。大学的课终于都过了。']
    ]
  },
  quitAfterTenYears: {
    who: 'quitTeacher',
    title: '在幼儿园工作十年，手里还没下家',
    guidedTitle: '在幼儿园工作十年，手里还没下家',
    text: '毕业后就一直在同一家幼儿园。压力一大，身体也难受。想过走，又不知道离开以后能做什么。',
    chapterOpening: '一位幼儿园老师从毕业起就在同一家园，做到第十年，压力一大身体也难受。手边还没有下一份工作。\n要是现在辞职，眼下这份收入就断了。',
    passages: { 0: '看予于自述在幼儿园工作十年、离职时未准备下家和随后几个月焦虑的段落' },
    choices: [
      ['先提出辞职', 'saveBeforeLeaving', '没有提前准备下一份工作，也没拿到补偿。原来的工作停了，焦虑却持续了几个月。']
    ]
  },
  saveBeforeLeaving: {
    who: 'quitTeacher',
    title: '后来又要换工作，这次离开前准备什么？',
    guidedTitle: '后来又想离职，这次先留出生活费',
    text: '上一次离职后的空档让你记得很清楚。这次还在上班，有时间先确定住处和能留出多少存款。',
    passages: { 0: '看予于自述再次离职前先落实住处、每月攒两千并持续三个月的段落' },
    choices: [
      ['先确定住处，每月强存两千', null, '你攒了三个月。再次提出离职时，住的地方和手头的储备都有了着落。']
    ]
  },
  searchAfterQuitting: {
    who: 'quitJobSearch',
    title: '辞职以后，投出去的简历一直没回音',
    text: '手上有一点积蓄，父母也能搭手。你本来想一边休息一边慢慢找工作，没给自己定时间，也没调整日常开支。',
    passages: { 0: '看 Angela 自述离开第二份工作后在招聘网站投递两个月及面试反馈的段落' },
    choices: [
      ['继续在招聘网站投递', 'acceptQuickOffer', '过了两个月，投过的简历和做完的面试多半没有回音。慢慢挑的打算开始变得难以维持。']
    ]
  },
  acceptQuickOffer: {
    who: 'quitJobSearch',
    title: '找了一阵工作，接下眼前这份录用吗？',
    text: '找了好一阵，终于等到录用。现在得答复。摆在眼前的条件，还得和手里能等的时间一起算。',
    compareAfter: ['searchAfterQuitting'],
    passages: { 0: '看 Angela 自述投简历两个月后面试当天收到录用并接受的段落', 1: '看 sixstring480 对门店实际时薪、拒绝及一周后拿到另一份录用的自述', 2: '看发帖人谈被裁后的空档、几天内答复、搬迁成本和拒绝以后的状态', 3: '看 2022 年 8 月 26 日下午 1:52，The New Wanderer 谈当天录用、24 小时答复及拒绝后一段时间没有新录用的留言' },
    choices: [
      ['先接下这份工作', 'searchWhileEmployed', '你接受了这份录用。回想辞职时想自己慢慢挑，最后还是在压力下接了眼前的机会。'],
      ['拒绝降了时薪的录用，接着找', null, '一周后，你收到另一份录用，时薪是门店那份的两倍，方向也更接近你想做的工作。', 'declineLowOffer'],
      ['几天内回绝需要自费搬家的录用', null, '你没有为这份工作搬去外地。写下这段经历时，你仍没有工作，也在犹豫要不要再联系这家公司。', 'declineRelocationOffer'],
      ['谢绝当天发来的录用，等其他面试', null, '你谢绝了当天的录用。手头还有其他面试，但接下来有一段时间，你没有收到新的录用。', 'declineOneDayOffer']
    ]
  },
  searchWhileEmployed: {
    who: 'quitJobSearch',
    title: '经历过上一次空档，这回手头还有工作',
    text: '有了上一次求职空档的经历，这回你手头还有在做的工作。',
    passages: { 0: '看 Angela 自述末尾对照两次找工作的段落，在职投递不到一个月已有回音' },
    choices: [
      ['留在现岗位，先把简历投出去', null, '在职找工作不到一个月，就有了回音。']
    ]
  },
  negotiateCommute: {
    who: 'moveNearJob',
    title: '上份工作单程一个半小时，新岗位也离家远',
    text: '上份工作单程一个半小时，一个多月就撑不住了。这次面试前你先查地图，真要搬家，开销也得算进去。',
    chapterOpening: '去面试前，一位求职者先打开了地图。上一份工作单程要一个半小时，做了一个多月就撑不住了。\n这家公司也离家远，搬过去要多花的钱得算进开支。',
    passages: { 0: '看童先生谈面试前查通勤、把距离用作谈薪条件、接下录用后因试用期顾虑先不搬' },
    choices: [
      ['谈薪时把通勤和搬家成本提出来', 'delayCommuteMove', '公司给出了你能接受的报价。你接了工作，但还在顾虑试用期，住处没立即定。']
    ]
  },
  delayCommuteMove: {
    who: 'moveNearJob',
    title: '刚接下工作，先搬还是做一阵再看？',
    text: '新工作离现在的住处远。要在上班前把住处定下来，还是先看看这份工作能不能做下去？',
    compareAfter: ['negotiateCommute'],
    passages: { 0: '看童先生说先从原住处出发、坐摩的换地铁和工作一个多月后无法继续通勤的段落', 1: '看播客单集简介的「跨城找房搬家」，以及随后办入职的段落' },
    choices: [
      ['先从原住处继续通勤', 'moveCloserToWork', '每天早早出门，路上要换两条地铁线。工作一个多月以后，你已经很难维持这趟往返。'],
      ['先在苏州签房，搬过去再入职', null, '第一次看中的两套都被别人签走。你又跑一趟苏州，定下离公司近的房子。搬运被临时加价几次，最后还是在入职前搬进去了。', 'moveBeforeStarting']
    ]
  },
  moveCloserToWork: {
    who: 'moveNearJob',
    title: '原处房租便宜，这段通勤已经撑了一个多月',
    text: '继续住在原处可以少花房租，但每天来回所耗的时间已经影响到你。',
    passages: { 0: '看童先生说通勤一个多月后搬家，房租上涨与用时至少减半的段落' },
    choices: [
      ['搬到离工作更近的住处', null, '每月房租涨了不少，通勤时间至少缩短了一半。']
    ]
  },
  moveOutForRent: {
    who: 'moveFarForRent',
    title: '城里的两居每月五千五，还租在这里吗？',
    guidedTitle: '房山的房租低，上班却更远',
    text: '你在北京工作，结婚后租了两居。两年下来，房租花了十三万多。房山有便宜不少的两居，路上要多花时间。',
    chapterOpening: '一对在北京租两居的夫妻算了笔账，两年房租花了十三万多。房山也有两居，一个月能省两千多，上班的路却要走得更久。',
    passages: { 0: '看《北漂十年，我从三环一步步搬到六环房山》中两处两居室的月租价格和搬家后的通勤' },
    choices: [
      ['把家搬到六环房山', null, '月租从五千五降到三千三，每月留下约两千二。通勤却长了不少，你开始重新考虑要不要留在北京。']
    ]
  },
  uniform: {
    who: 'schoolUniform',
    title: '校服穿小了，去哪里换一套？',
    text: '孩子的校服已经不合身。有的学校设了循环驿站，也有同校家长在群里转手。',
    chapterOpening: '孩子的校服已经穿小了。有的学校午休能去循环驿站找冲锋衣和棉袄，也有家长在同校群里等合适的尺码。',
    passages: {
      0: '看潮新闻开头，长峙小学的学生午休去校服循环驿站领冲锋衣和棉袄',
      1: '看厦门招考刊载的佘峥采访，「旧校服免费赠送活动」一节末尾的匿名家长讲述',
    },
    choices: [
      ['午休去学校循环驿站找', null, '午休多走一趟，领到合身的冲锋衣和棉袄。'],
      ['在同校家长群等合适尺码', null, '你在群里低价买了几套校服，拿回家清洗了两遍。', 'groupUniform']
    ]
  },
  pickupSchool: {
    who: 'requestLeave',
    title: '三点多放学，你还在上班，孩子谁接？',
    text: '原本一周只有一天放得早，还能开口请假。有一天又取消了延时，工作也不能天天提前走。',
    chapterOpening: '一所小学原来每周一放得早。一位家长还能找主管请一次假，后来周五也取消了延时。\n孩子要在三点多接走，公司却不能每次都提前下班。',
    nextChapter: { 1: 'renewAfterschoolCare' },
    passages: { 0: '看顶端新闻中郑东新区家长刘女士回忆周一请假接孩子及周五的变化', 1: '看同一报道中金水区家长因没有老人帮接、下班较晚而付费使用晚托的段落' },
    choices: [
      ['跟主管请假，自己去接', 'schoolSchedule', '原来每周一需要请一次假。周五也取消延时以后，同样的安排一周得做两次。'],
      ['给孩子报付费晚托', null, '学校的延时服务结束时，单位还没下班。你付费给孩子报了晚托班。', 'afterSchool']
    ]
  },
  waitAtSchoolGate: {
    who: 'aftercareTeacher',
    title: '托管时间到了，还有一个孩子没接走',
    text: '学后托管五点半结束。五点十分起就陆续有家长来接，你还在校门口。时间过了，最后一个孩子的家长还没到。',
    chapterOpening: '金华一所小学，托管五点半结束。家长陆续把孩子接走，只剩最后一个孩子没等到家长。\n你是四年级班主任，还在校门口等。',
    closingTitle: '五点五十',
    nextChapter: { 0: 'renewAfterschoolCare' },
    passages: { 0: '看浙江在线开学走访「老师“上岗”家长“减负”」末尾，金华仙源湖实验学校的托管结束时间和班主任金凌萍回食堂的段落' },
    choices: [
      ['在校门口等家长来接走孩子', null, '下午五点五十，家长赶到，接走了最后一个孩子。你才转身回食堂吃晚饭。']
    ]
  },
  renewAfterschoolCare: {
    who: 'aftercareRenewal',
    title: '社区晚托开过一学期，新学期又到了',
    text: '妈妈下班晚，放学时常常赶不过来接你。五月社区开办晚托班，你是最先报名的学生之一。\n新学期开学了，晚托班又开始报名。',
    chapterOpening: '江门白沙社区，小艺从五月起就上社区晚托。妈妈下班晚，放学后可以在那里等她。\n新学期开学了，晚托班又开始报名。',
    closingTitle: '开学后的放学路',
    actionLabels: { 0: '新学期继续上社区晚托' },
    passages: { 0: '看江门日报「1个试点成熟了，新学期推广到6个社区」开头，小艺续报、母亲谈接送及老师带队的段落' },
    choices: [
      ['六年级继续上晚托', null, '新学期放学后，你和同学跟值日老师一起走到白沙社区党群服务中心。妈妈说，社区晚托已经成了你生活的一部分。']
    ]
  },
  schoolMeal: {
    who: 'specialMeal',
    title: '学校的午饭有不能吃的东西，中午在哪吃？',
    text: '到了午饭时间，别的同学照常吃饭。你有些食物不能碰，这顿饭得先弄清楚哪些能吃，再决定从哪里准备。',
    chapterOpening: '到了午饭时间，同学们往食堂走。一名对某些食物过敏的孩子，原来得回家吃完再来。后来学校有了专窗，可以另外领一份餐。',
    passages: {
      0: '看扬子晚报开头，苏州大儒实验小学学生说过去午间得回家吃饭',
      1: '看「食堂设立特殊窗口」中学生到窗口报班级、工作人员核对信息后配餐的段落',
      2: '看皓皓家住学校附近，外婆或奶奶用饭桶送饭，从一年级教室到二年级食堂的段落',
    },
    choices: [
      ['午间回到家吃饭', null, '中午要离开学校回家，吃完再回去。跟同学一起吃午饭的时间也少了。'],
      ['食堂有专窗后，到窗口领专餐', null, '工作人员核对信息后给你配餐。午饭时间可以留在学校，和同学坐在一起。'],
      ['让住得近的长辈把餐送到学校', 'mealAtSchool', '长辈要另做一顿，提着饭桶跑一趟。刚上小学时饭送到教室，后来要送到食堂。', 'mealDelivery']
    ]
  },
  elderDay: {
    who: 'dayCare',
    title: '白天排不开照护，要固定日托还是有事再找替班？',
    text: '白天有人脱不开身，家里还需要有人接手照料。是每天都有这一段空当，还是只有几天赶不开，得先算清楚。',
    passages: { 0: '看潮新闻「照护难题怎么解」中老庄的七小时社区日托及女婿的照护反馈', 1: '看重庆日报「喘息服务让失能老人的儿女喘口气」中吴馨住院、提前出院接母亲的段落' },
    choices: [
      ['每天送社区日托，下午接回', null, '早上九点送、下午四点接。白天有人接手，夜里照料仍在家里。'],
      ['需要时再安排几天托管', null, '自己住院检查时，先把母亲送到养老服务站。提前出院去接她，正遇上护理员推她在小区散步。', 'respite']
    ]
  },
  retireClass: {
    who: 'flute',
    title: '退休后想学点东西，第一堂课去哪？',
    text: '退休以后，想腾出一段时间学点东西。先看看课开在哪儿、每周能不能去，以及出门这段路走不走得动。',
    passages: {
      0: '看「葫芦丝吹响新生活」中杨晓春讲皋兰学习点、报名和换气及指法练习的段落',
      1: '看「七十七岁学魔方」中苗红讲行动不便、院内开班和练了约半年的段落',
      2: '看老年大学学员自述开头，退休后的照护安排、六十二岁报名和之后学会读五线谱',
    },
    choices: [
      ['就近去街坊的学习点练葫芦丝', 'teachFlute', '不用跑很远就能练习。起初在教室里跟着练换气和指法，慢慢有了一点基础。'],
      ['在养老院报名魔方课', 'cubeRace', '课就在院内，腿脚不便也能参加。起初要一点点练，约半年才会自己复原。', 'cube'],
      ['等照护时间松下来，报名学琴', null, '六十二岁时上了零基础班，从辨认五线谱开始。在课上也能认识有同样兴趣的人。', 'piano']
    ]
  },
  retireTeach: {
    who: 'taiChiJob',
    title: '退休后想把手艺教出去，第一堂课在哪开？',
    text: '你练过多年的太极，社区学堂在招兼职老师，志愿队也有人去学校社团。两条路对接的学员年龄不同。',
    passages: {
      0: '看「老有所为 打造家门口的老年学堂」中李建中通过面试，在丰台养老服务中心教入门太极的段落',
      1: '看「把文化传承带进校园」中张琴与校内教师谭文群配合，长期指导宁陕小学社团的段落',
    },
    choices: [
      ['去社区学堂面试兼职老师', null, '通过面试后，你在丰台一家养老服务中心带入门太极课。当天有二十多位学员跟着练。'],
      ['跟志愿队到学校带社团', null, '你和校内老师长期协作，教孩子们练三十二式太极剑。你在队列里帮孩子纠正站姿和握剑动作。', 'taiChiVolunteer']
    ]
  },
  major: {
    who: 'manage',
    title: '填志愿时，先听家里对就业的判断吗？',
    text: '成绩出来了。家里先考虑毕业能不能找到工作，你想把真正想学的专业留在志愿里。',
    passages: {
      0: '看张颖钰采访上大学前的专业选择，杜青云的父亲看重就业，后来他发现不适合所学专业',
      1: '看电大蛙泳王写自己如何选建筑志愿，二〇〇五年本省名额及改报西安同城院校的段落',
    },
    choices: [
      ['听父亲的意见，报管理学院', 'majorTalk', '你进了管理学院。真正上了专业课后，才发现这个方向不是自己想长期学的。'],
      ['换一所学校，把建筑留在志愿里', 'graduateWork', '你换到同城的另一所学校，仍然报了建筑。选定学校以后，至少不用放掉原来想学的东西。', 'arch']
    ]
  },
  collegeChange: {
    who: 'manage',
    title: '原专业越读越不合适，还要留在学校吗？',
    text: '原来的专业越读越吃力，到了该重新打算的时候。\n学校什么时候受理转专业，没过的课还有没有机会补，都会影响你还能怎么走下去。',
    chapterOpening: '北大，大二下学期，一位学生想换专业，已经错过了申请窗口。\n要是留在原专业，还有没过的课要补。要换方向，就得看学校什么时候接收转系申请。',
    passages: {
      0: '看张颖钰采访中杜青云大二下错过转专业窗口、电话告知父亲及父母大三下同意退学的段落',
      1: '看媛来很快乐的回答后半，自述从历史转到英语系、一年补两年课及免听仍要考试',
    },
    choices: [
      ['错过窗口后，先和父亲谈退学重考', 'leaveCollege', '父亲头一次不同意，你回学校又读了一段。到了大三下，办不办手续又摆到了眼前。'],
      ['窗口还开着，申请转系继续读', null, '转去了英语系。原来没修的课一次涌进课表，一年要补两年的课。', 'transfer'],
      ['在原专业留下来集中重修', 'retakeMorning', '八门没过的课要跟现在的课一块排。同一时段，有时三栋楼里各有一门课。', 'repeatStudent']
    ]
  },
  graduateWork: {
    who: 'arch',
    title: '离开学校时，用什么敲第一份工作的门？',
    text: '第一份工作的简历就要发出去了。你打算拿学校里的专业，还是拿课堂外做出的作品去敲门？',
    afterEnd: { 1: 'planMakeupStudyAfterSigning' },
    passages: { 0: '看电大蛙泳王回答开头，从二〇一〇年起在北京做建筑设计的自述' },
    choices: [
      ['沿建筑专业去做设计', null, '大学里坚持留下的建筑志愿，成了找工作时能用的专业背景。你开始在北京做建筑设计。'],
      ['带上做过的内容作品，去找另一种岗位', null, '你在日本做过的美妆内容变成了求职材料。当地公司看到这段经验后，你和他们签了约。', 'beauty']
    ]
  },
  leave: {
    who: 'hobbyGame',
    title: '想做别的事，这份工资还留不留？',
    text: '你手上还有一份工资，也有一件一直想试的事。眼下的工作能付房租和生活费，也占着大半天。\n先留着这份收入，用下班时间做，还是等有了具体机会再走？',
    chapterOpening: '一个下班做手机游戏的开发者，白天在一家互联网公司上班。工资有着落，作品只能等下班做。\n工作和想做的事同时占着时间，眼下要给哪边腾地方？',
    passages: {
      0: '看开发者五年复盘「第一坑」开头，查资料、学 Xcode 和 Swift、做出手机游戏的段落',
      1: '看界面文娱与杨笠的对话，回忆在北京当前台、收到俱乐部编剧邀约并在试用期后辞职',
      2: '看粥粥写离开北京的电商岗位、报名学街舞以及后来继续练舞作为锻炼的几段',
    },
    choices: [
      ['先留着工作，晚上做自己的作品', 'switchToUnityAfterDelisting', '工资暂时有着落。你用业余时间自学，做出了第一款 iOS 手机游戏。'],
      ['有小编剧邀约后，辞掉前台', 'runway', '你做了几个月前台，试用期一过就辞职了。俱乐部有编剧机会，但当时写作和演出的收入都很少。', 'writer'],
      ['先离职学街舞，再想要不要当职业', null, '你结束了做了一年多的电商工作，报了街舞班。后来继续练舞，把它留作爱好。', 'dance']
    ]
  },
  publish: {
    who: 'hobbyGame',
    title: '终于有个能玩的版本，谁来发出去？',
    text: '终于有一个能拿给人玩的版本。接下来要开商店页、做宣传，还要想办法让游戏在其他平台跑起来。',
    chapterOpening: '一位业余开发者已经把手机版游戏做了出来。有人来谈发行合作，后面还要做 PC 版。宣传、移植和上线这些事，谁来负责？',
    choices: [
      ['和发行方合作，再做一个 PC 版', 'waitRelist', '手机版让发行方找了过来。合作以后还有新的活，花约八个月把游戏做成 PC 版。'],
      ['自己发行，请外面的人做公关和移植', 'launchOutage', '发布安排仍由自己掌握。公关和移植可以交给伙伴，上传构建和发售时间还得自己负责。', 'selfPublish']
    ]
  },
  runway: {
    who: 'writer',
    title: '离开固定工资后，这个月的日常开支从哪出？',
    text: '固定工资已经停了。试着接活或者做作品的这段时间，房租和吃饭的钱还是得付。',
    passages: {
      0: '看杨笠回忆二〇一七年六月起在北京的一年多、房租生活费由母亲汇款支持的问答',
      1: '看周婷辞去保姆工作后，经家政公司做午间兼职厨师、工资和回家喂父亲午饭的段落',
    },
    choices: [
      ['接受家人帮忙，继续试新的工作', null, '母亲帮忙付房租和生活费，你把更多时间放在写段子和演出上。'],
      ['只接午间两小时的零工', null, '你每天十一点到一点在雇主家做饭，每月挣三千元。做完先赶回家喂父亲，你自己的午饭常得推到两点以后。', 'kitchen']
    ]
  },
  marriage: {
    who: 'simpleWedding',
    title: '领证和结婚仪式，想先做哪一步？',
    text: '要一起过日子了，领证和婚礼都还需要谈。登记得商量时间，仪式也牵涉双方家里。先把哪件定下来？',
    chapterOpening: '两个人商量登记，双方父母也关心婚礼怎么安排。也有一对已经定了婚礼，领证的日子还没商量好。',
    passages: {
      0: '看《联合早报》开头，冯琳芮谈领证后一直没打算办婚礼，以及父母后来催促',
      1: '看「无证婚姻」一节开头，宋怡回忆买房装修、筹备并办完婚礼，以及那时还没领证',
    },
    choices: [
      ['先领证，仪式以后再考虑', 'ceremony', '登记先办完了，但双方父母还是关心有没有婚礼。这件事过了一阵又被提起来。'],
      ['先办仪式，登记的事两个人再谈', 'afterCeremony', '宾客看到的是婚礼。仪式结束以后，你们还得自己商量登记和怎么向家里开口。', 'noCertificate']
    ]
  },
  ceremony: {
    who: 'simpleWedding',
    title: '已经领证，想给仪式留多大地方？',
    text: '你们原来打算领了证就算结婚，没有把传统婚礼排进计划。\n家里人盼着办一场，你们也想给这一天留点记录。办到哪一步，要两个人商量。',
    compareAfter: ['marriage'],
    passages: {
      0: '看冯琳芮反复同父母和婚庆公司沟通，删掉接亲、堵门等流程，在鞍山简办婚礼的段落',
      1: '看杨子羽谈只请跟拍摄像师记录民政局领证过程和希望保留休息时间的段落',
      2: '看刘念讲述两人把钱留给装修和蜜月，以及圣诞节领证后出发旅行的段落',
    },
    choices: [
      ['和父母商量，办一场简单婚礼', null, '家人有机会到场，你们省掉接亲、堵门等流程，还是给这一天留了一场聚会。'],
      ['只请人跟拍领证当天', null, '摄像师拍下了两人在民政局办理登记的过程。这段影像就成了你们的仪式记录。', 'photoWedding'],
      ['省下婚宴，领证后去旅行', null, '你们在陕西登记，第二天就飞往杭州，旅行了两个星期。', 'travelAfterRegistration']
    ]
  },
  holiday: {
    who: 'separateHoliday',
    title: '两边父母都想见你们，过年回哪家？',
    text: '两边父母住在不同地方，过年都想见你们。\n能不能一起走，要把值班、路上的时间和长辈的安排放在一起算。',
    passages: { 0: '看「各回各家，各找各妈」开头，米妮从成都飞上海、计划转高铁回泰州，丈夫留在成都过年' },
    choices: [
      ['两个人各回自己父母家', null, '你从成都飞上海，计划见完朋友再坐高铁回泰州。伴侣留在成都陪父母。'],
      ['带自己父母一起去伴侣老家', null, '两家人一起到了邯郸的祖宅。你们能一起吃除夕饭，第二天还要跟着伴侣学当地的拜年礼节。', 'togetherHoliday']
    ]
  },
  parenthood: {
    who: 'twoPeople',
    title: '一起过了几年，还沿用当初的生育决定吗？',
    text: '原来商量好不生孩子，日子一直按两个人来过。几年过去，再谈起这件事，你们还想照原来的决定往下走吗？',
    passages: { 0: '看受访者谈和伴侣形成不生育默契，以及从三十岁起收集养老院信息、每月往养老基金账户存钱的段落', 1: '看饭饭口述第一节，丈夫尊重不生育决定，以及第三节，她在母亲和爱犬离世后改变主意、开始为备孕做准备' },
    choices: [
      ['维持两人生活，把以后的照料提上日程', null, '你从三十岁开始收集养老院信息，还为自己开了一个账户，每月存一笔钱。'],
      ['改变主意，开始为备孕做准备', null, '你辞职休息了一段时间，也做了心理咨询。当时你想先重新安排自己的生活，为怀孕做准备。', 'reconsider']
    ]
  },
  home: {
    who: 'bj',
    title: '今晚在哪座城睡？',
    text: '你在北京上班，伴侣和孩子搬去了张家口。下班回到北京的出租屋，你吃过饭常常就往床上一躺。\n这笔房租，也可以用来付每天往返的车费。今晚往哪边走？',
    chapterOpening: '下班后的北京出租屋里，一位父亲常常吃过饭就往床上一躺。伴侣和孩子已经搬去了张家口。\n手上这笔房租，也可以拿来付每天往返的车费。一边省的是路上的时间，一边是晚上能见到孩子。',
    afterEnd: { 0: 'tryDailyFromZhangjiakou' },
    resultTitles: { 0: '晚上还是回北京的出租屋', 1: '往返成了日常，晚上能回家' },
    passages: {
      0: '看九派新闻李先生口述，妻儿去张家口定居后他先独自在北京租房的段落',
      1: '看九派新闻李先生口述，试行一周、改为日常通勤后的作息',
    },
    choices: [
      ['工作日先留在北京租住', null, '白天照常在北京上班，晚上回出租屋。房租还得交，平日下班也见不到孩子。'],
      ['回家人那边住，每天往返', null, '你把租房的开支改花在车票上，试行一周后开始天天往返。采访时已是第三年。你通常清晨六点前出门，晚上八点半到九点回家。']
    ]
  },
  tryDailyFromZhangjiakou: {
    who: 'bj',
    title: '工作日在北京租房，家人还在张家口',
    text: '工作日下班，你还是回北京的出租屋。伴侣和孩子在张家口。你想跟家人算算，把房租用来买一周的往返车票，能不能试着天天见面。',
    closingTitle: '试完第一周之后',
    passages: { 0: '看九派新闻「李先生 河北张家口往返北京 每天通勤」口述中的北京租房、试一周和受访时的通勤状态' },
    choices: [
      ['和家人商量，先试一周每天往返', null, '试了一周，你觉得还能坚持，就把往返变成了日常。采访时已是第三年，通常早上六点前出门，晚上八点半到九点回家。']
    ]
  },
  weekly: {
    who: 'ty',
    title: '这个周末，什么时候返程？',
    text: '周五下班以后，你在石家庄换车，凌晨才到家。到了周末，你会带孩子爬山或做些户外运动。\n周一还得在北京打卡。少住一晚，还是少睡几小时？',
    afterEnd: { 0: 'moveReturnToMonday' },
    passages: {
      0: '看九派新闻张先生回忆最初周日下午回北京、家人在分别时舍不得的段落',
      1: '看九派新闻张先生回忆改到周一凌晨三点起床、十点左右到北京公司打卡的段落',
    },
    choices: [
      ['周日下午先回北京', null, '周一早上已经在北京，但周日后半天得留给返程。每次出门分别，家人都有些闷闷不乐。'],
      ['在家多留一晚，周一凌晨起床走', 'weather', '周日晚上还在家。凌晨三点起床时，家人多半还在睡。照平常的车程，到公司差不多十点。']
    ]
  },
  moveReturnToMonday: {
    who: 'ty',
    title: '周日就得分别，周一又得赶到北京打卡',
    text: '周日离开太原时，家人有些舍不得。晚一点走就能多待一晚，但周一仍要赶到北京打卡。',
    afterEnd: { 0: 'weather' },
    passages: { 0: '看九派新闻张先生口述，周日下午返京时的分别，以及后来实际改成周一凌晨出门' },
    choices: [
      ['改成周一凌晨三点起床出门', null, '你在周日晚上留在太原，趁家人还在睡出门。按平常的路程，到北京公司差不多十点。']
    ]
  },
  daily: {
    who: 'hz',
    title: '每天往返这一百多公里，怎么走？',
    text: '你和伴侣在深圳两处上班，孩子和老人在惠州。火车能接上地铁，开车的话，两个人也能一起走一段。\n这一百多公里，你们要天天往返。',
    chapterOpening: '孩子和老人在惠州，你和伴侣各自在深圳上班。坐高铁再换地铁，一天在路上的时间加起来将近四小时。\n如果两个人一起开车，到其中一人的公司后，还得再接一段地铁。',
    afterEnd: { 0: 'buyCarAfterPublicTransit' },
    passages: {
      0: '看九派新闻翠翠口述头半年试过高铁转地铁和地铁转公交，两种走法单程均约两小时',
      1: '看九派新闻翠翠口述买车后共走一段、另一人换乘以及高峰用时的段落',
    },
    choices: [
      ['先坐高铁，再转地铁', null, '暂时不用买车。算上换乘，单程大约两小时，一天近四小时都在路上。'],
      ['买车，两个人一起开车往返', 'pickup', '高峰期单程从约两小时缩到约一个半小时。两个人共用一辆车，离公司更远的人还得接地铁。']
    ]
  },
  buyCarAfterPublicTransit: {
    who: 'hz',
    title: '高铁和公交都试过，两人的公司还隔着十几公里',
    text: '高铁接地铁走过，地铁接公交也试过。两人的公司相隔十几公里，一辆车能走共同的一段，剩下一段仍要换乘。',
    afterEnd: { 0: 'pickup' },
    passages: { 0: '看九派新闻翠翠口述，从换乘公共交通到买车、夫妻共用一辆车的段落' },
    choices: [
      ['买一辆电车，下班后一起开回惠州', null, '你们开始一起开车。早上到翠翠的公司后，另一人下车换地铁。赶上高峰时单程约一个半小时。']
    ]
  },
  visits: {
    who: 'sj',
    title: '这一周，谁去见谁？',
    text: '你在北京做新项目，周五有时要应酬。伴侣留在石家庄的新房里准备考研，平时你们就开视频。\n能见面的时间在周末。周五下班可以去北京西站，也可以请伴侣从石家庄过来。',
    chapterOpening: '石家庄的新房里，伴侣在准备考研，平时只有猫作伴。你留在北京做项目，工作日只能开视频。\n到了周末，谁坐车去见谁？',
    passages: {
      0: '看「新婚半年后分居两地」赵成功说自己周五从北京西站出发、周日返京的部分',
      1: '看赵成功谈北京工作繁忙时妻子周五上午到北京、周一返石家庄的部分',
    },
    choices: [
      ['我去石家庄，周日再赶回北京', null, '周五下班去北京西站，周日再回北京。两段车程都由你来走，伴侣可以留在石家庄。'],
      ['这次让伴侣来北京，周一再回去', null, '伴侣周五上午坐车来北京。你能在北京处理工作和应酬，这一趟的来回车程由对方承担。']
    ]
  },
  weather: {
    who: 'ty',
    title: '天气会打乱返程，你还等到原定时间吗？',
    text: '平时周一凌晨出发还能赶上打卡。有次大雪让原车停运，另一次暴雨打乱了已经开始的行程。',
    chapterOpening: '周末在太原陪家人，周一一早还得回北京上班。平时凌晨出门来得及，遇到大雪或暴雨，原定的列车却可能停运。',
    resultTitles: { 0: '大雪停运，改为提前返京', 1: '暴雨耽搁，到北京已是下午四点' },
    passages: {
      0: '看九派新闻张先生口述末尾，从下雪造成列车停运到只能提前返程',
      1: '看九派新闻张先生口述末尾，另一次暴雨当天凌晨出发、下午四点到京的段落',
    },
    choices: [
      ['遇到大雪停运时提前返程', null, '原来的车走不了，你得提早离开太原。原本留给家人的时间随之缩短。'],
      ['按凌晨计划出门，途中继续等车', null, '你凌晨三点出了门，暴雨让多趟车停运。那一次你到北京时已是下午四点。']
    ]
  },
  rail: {
    who: 'xg',
    title: '每天往返两座城，怎么配合上下班时间？',
    text: '白天在一座城上班，晚上想回另一座城住。得先把上下班和两头的车次对上。哪几天能坐车，哪几天得另想办法？',
    chapterOpening: '在武汉五点半下班，原来能赶上六点半回孝感的高铁。时刻一改，这趟车只在周五和周日开。\n周一到周四晚上，也得想办法回家。',
    passages: {
      0: '看武汉晚报第八版王军口述，十月时刻调整前的晚班、调整后周一至周四开车而周五仍坐高铁',
      1: '看时代周报第七版「那些坐火车通勤的年轻人」开头，伍月从十堰乘 K258 到襄阳的经过',
    },
    choices: [
      ['周一到周四开车，周五还坐高铁', null, '周一到周四不用再赶晚班车。这几天得自己开车，周五还有合适的高铁可坐。'],
      ['找一班能配合上班的普速列车，提早出门', null, '你得五点多起床，先打车去十二公里外的车站。靠早出门才能赶上八点半上班。', 'sy']
    ]
  },
  pickup: {
    who: 'hz',
    title: '车只有一辆，两份工作怎么配合？',
    text: '两个人都要通勤，车却只有一辆。',
    compareAfter: ['daily'],
    afterEnd: { 0: 'workFromHomeAfterTyphoon', 1: 'waitForFridayRide' },
    passages: {
      0: '看九派新闻翠翠口述开头，从早晨分段接地铁到丈夫先下班后在翠翠公司碰头',
      2: '看论坛同帖全文里 MMACH 5 于 2014 年 1 月 8 日的回复，换工作后的距离、夫妻用车与周二周四的换乘安排',
    },
    passageSources: { 2: 'https://www.bikeforums.net/commuting/929093-asking-too-much-just-matter-conditioning-printthread.html' },
    choices: [
      ['继续现在的工作，接驳地铁再碰头', null, '早上开到一方公司，另一方再接地铁。晚上先下班的人折回公司碰头，你们才一起开回惠州。'],
      ['换成能准时下班、离家路上更顺的岗位', null, '五点下班后，你能在公司楼下等车。回家用的时间少了，新工作的工资也少了一半。', 'ft'],
      ['周二周四骑车接公交，伴侣需要时用车', null, '一周有两天只骑几英里到公交站，接下来的路坐公交。妻子要用车的时候，你也能按这个办法上班。', 'bikeToBusForWork']
    ]
  },
  workFromHomeAfterTyphoon: {
    who: 'hz',
    title: '台风天车送检了，第二天单位照常上班',
    text: '一次台风天，你和伴侣开车回家遇到路面积水，车亮起故障提醒，被送去检修。第二天台风还在，两家单位都有居家办公的安排。',
    ending: '车送检后，翠翠和伴侣第二天都申请了居家办公，暂时停了一天跨城通勤。',
    passages: { 0: '看九派新闻翠翠口述中台风积水、车辆送检和两人申请居家办公的段落' },
    choices: [
      ['各自向公司申请当天居家办公', null, '那天你们都在家工作，车停了一天接受检修。平时跨城开车的安排，在这一天换成了临时居家。']
    ]
  },
  family: {
    who: 'tz',
    title: '两地住久了，谁能在工作日照顾家里？',
    text: '家里的人需要日常照料，远处那份工作又撑着家里的开销。你得重新安排谁住哪儿、谁能回来帮忙。',
    afterEnd: { 1: 'studyLanguageWhileCaring' },
    passages: { 1: '看十点人物志乐苹一段，夫妻决定由谁留京上班，以及婆婆生病时丈夫请假回家的记录' },
    choices: [
      ['接孩子到工作城市，请母亲来一起照顾', 'distance', '孩子的日常照护搬到了上海，有祖母在身边帮忙。但孩子想见妈妈，还是得等回台州。'],
      ['维持两地住，老人病时由远方的伴侣请假回来', null, '你平日留在河北照顾婆婆。她生病时，在北京上班的伴侣会请假跨城回来搭手。', 'he']
    ]
  },
  studyLanguageWhileCaring: {
    who: 'he',
    title: '白天得照顾婆婆，附近的工作收入有限',
    text: '你留在河北照顾婆婆，提醒她吃药，陪她晒太阳。附近找到的工作月薪不到四千，线上家教也试了两个月，收入太低就放下了。\n大学读的是英语，你还想学一门语言。白天的时间腾不出来，晚上还有一段空当。',
    closingTitle: '晚上的三个小时',
    nextChapter: { 0: 'jobWithCareTime' },
    passages: { 0: '看通勤婚姻报道中留在河北的妻子试做家教、同丈夫长聊后报名语言网课和考试的段落' },
    choices: [
      ['报小语种网课，晚上学语言做题', null, '白天照常买菜、做饭、照顾家里，晚上你留出三个小时学习。后来报了 B2 考试，想给将来找工作多留一种选择。']
    ]
  },
  work: {
    who: 'ft',
    title: '要保住工资，还是把傍晚拿回来？',
    text: '原来的收入能撑住日常开销，代价是常常天黑才到家。你要把现在的工作换成什么样？',
    afterEnd: { 0: 'waitForFridayRide', 1: 'visits' },
    passages: {
      0: '看陈思礼口述离开南山互联网岗位、改到福田培训机构、工资减半和回家做饭的段落',
      1: '看赵成功谈婚后半年回北京负责新项目、妻子留在石家庄和周末见面的段落',
    },
    choices: [
      ['接受降薪，换到五点能走的工作', null, '工资少了一半，晚饭前却往往已经到家。以前留给加班和通勤的傍晚，现在能买菜做饭。'],
      ['回机会更集中的城市工作，周末见家人', null, '你回北京做新项目，家人仍住石家庄。工作日各过各的，见面主要靠周末。', 'sj']
    ]
  },
  waitForFridayRide: {
    who: 'ft',
    title: '五点下班，另一边今晚得加班',
    text: '换到福田以后，你平时五点下楼，伴侣十分钟左右就能开车来接。沿着滨海大道和惠深沿海高速，通常六点半前能到家。\n今天周五，他临时得留下处理事情，到七点才忙完。',
    actionLabels: { 0: '等他加完班，再一起开车回惠州' },
    closingTitle: '夜里的盐排高速路口',
    passages: { 0: '看「放弃高薪收入、通勤3小时」一节，换岗以后的一次周五晚间接送与盐排高速路口的段落' },
    choices: [
      ['等他忙完，还是一起开车回惠州', null, '伴侣接到你时已经八点。经过盐排高速路口，排着许多亮灯的外地牌照车，你们聊起当初摇到的深圳车牌。']
    ]
  },
  distance: {
    who: 'tz',
    title: '平时各在一城，怎样一起过日子？',
    text: '你和孩子住在上海，伴侣仍在台州。平日能说上话，见面却要腾出整段时间。隔着两座城，怎么让家里的事都能一起参与？',
    passages: { 1: '看十点人物志陈邻口述增加自驾游后的段落，他和妻子分享上海的工作、午饭及孩子的日常' },
    choices: [
      ['每个月留一趟全家自驾游', null, '原有回家的频率不变，每月再留一趟全家出门的时间。相处不用全挤在到家后的几个小时。'],
      ['平时也把孩子和自己的日常讲给伴侣', null, '你会和妻子聊开会和午饭，也让她知道孩子在上海过得怎样。你希望这些小事让你们平时也有话聊。']
    ]
  },
  settle: {
    who: 'tz',
    title: '这几年，要不要在工作城市另安个家？',
    resultTitles: { 0: '孩子在上海住下了', 1: '孩子留在张家口，你每天往返' },
    text: '工作和家分开两地以后，一起吃饭、说说话的时间越来越难凑。你得想想是不是该把家重新安顿下来。',
    afterEnd: { 0: 'addFamilyTripsAfterMove' },
    nextChapter: { 1: 'visits' },
    passages: { 0: '看「通勤婚姻的苦和难，需要共同面对」里陈邻接儿子和母亲来上海、在闵行买房以及孩子想念母亲的段落' },
    choices: [
      ['在工作城市买下小两居，让孩子住过来', null, '你把孩子接到上海，请母亲来照看，也在闵行买了套小两居。孩子在上海有了固定的住处，妈妈仍住台州。'],
      ['保留家人在原来的住处，自己继续往返', null, '伴侣和孩子继续住在张家口。每天的往返由你承担，晚上可以回家陪孩子。', 'bj']
    ]
  },
  addFamilyTripsAfterMove: {
    who: 'tz',
    title: '孩子住在上海，家人留在台州',
    text: '你带孩子住到了上海，妻子还在台州。照原来的频率回去，一家人能凑在一起的时间还是不多。平日各忙各的，一起出门的时间得另外安排。',
    closingTitle: '一家人多一点共处时间',
    passages: { 0: '看十点人物志陈邻的采访，孩子住到上海后增加家庭自驾游、分享上海日常的段落' },
    choices: [
      ['照旧回家，每月再安排一次家庭自驾游', null, '你保留原来的返家安排，每月再排一次一家人的自驾游。平日也会把你和孩子在上海的日常讲给妻子听。']
    ]
  },
  leaveConsultingForChildcare: {
    who: 'oldPC',
    byline: '周花卷 · 上海 · 儿子三岁时',
    title: '孩子三岁了，外婆的膝盖越来越难受',
    text: '从上外毕业后，你在咨询公司做软件开发，经常加班和出差。孩子三岁前主要由外公外婆帮带，外婆膝盖越来越难受，爷爷奶奶还得照顾天津的老人。你和伴侣要一起算通勤、收入和谁能腾出时间。',
    passages: { 0: '看周花卷口述开头，咨询公司加班出差、外婆的膝盖、夫妻比较收入和通勤，以及 2015 年辞职后的零工' },
    choices: [
      ['和伴侣商量后，从咨询公司辞职照顾孩子', 'signChildUpForLego', '2015 年你辞职在家带娃。伴侣继续上班，你在家还能接些软件开发的活。']
    ]
  }
};

function loadCatalogScene({ choices, ...info }: CatalogScene): Scene {
  const scene: Scene = { ...info, text: storyText(info.text), choices: [] };
  for (const [pick, choice] of choices.entries()) {
    if (Array.isArray(choice)) {
      const [label, next, result, person] = choice;
      scene.choices.push([label, next, storyText(result), person]);
      continue;
    }
    const { id, legacyPick, label, next, result, person, condition, actionLabel, passage, afterEnd } = choice;
    scene.choices.push([label, next, storyText(result), person]);
    (scene.choiceIds ??= [])[pick] = id;
    if (legacyPick !== undefined) (scene.legacyChoiceIds ??= [])[legacyPick] = id;
    if (condition) (scene.choiceDetails ??= [])[pick] = condition;
    if (actionLabel) (scene.actionLabels ??= {})[pick] = actionLabel;
    if (passage) (scene.passages ??= {})[pick] = passage;
    if (afterEnd) (scene.afterEnd ??= {})[pick] = afterEnd;
  }
  return scene;
}

export const scenes: Record<string, Scene> = {
  ...Object.fromEntries(Object.entries(base.scenes).map(([id, scene]) => [id, loadCatalogScene(scene)])),
  ...scenesInDataFile,
};

// Different openings keep their original choice labels and positions for saved routes.
function shareActionResult(id: string, pick: number, sourceId: string, sourcePick: number) {
  const scene = scenes[id];
  const source = scenes[sourceId];
  scene.choices[pick][2] = source.choices[sourcePick][2];
  const passage = source.passages?.[sourcePick];
  if (passage) (scene.passages ??= {})[pick] = passage;
}

export const sharedActionResults = [
  ['holiday', 1, 'firstHoliday', 1],
  ['holiday', 2, 'firstHoliday', 0],
  ['holiday', 3, 'firstHoliday', 2],
  ['firstHoliday', 3, 'holiday', 0],
  ['afterHometown', 0, 'hometownBus', 0],
  ['family', 0, 'settle', 0],
  ['distance', 0, 'addFamilyTripsAfterMove', 0],
  ['fatherCare', 0, 'quitForCare', 0],
  ['runway', 1, 'noonJob', 0],
  ['publish', 0, 'portGame', 0],
  ['publish', 1, 'launchGame', 0],
  ['collegeChange', 2, 'retakeClasses', 0],
  ['graduateWork', 1, 'abroadWork', 0],
  ['pickup', 1, 'work', 0],
  ['settle', 1, 'home', 1],
  ['careWork', 0, 'leaveConsultingForChildcare', 0],
] as const;

// The same question can be found with either of its original directory titles.
const [separateLabel, separateNext, separateResult] = scenes.holiday.choices[0];
const [videoLabel, videoNext, videoResult] = scenes.firstHoliday.choices[0];
scenes.firstHoliday.choices.push([separateLabel, separateNext, separateResult, 'separateHoliday']);
scenes.holiday.choices.push([videoLabel, videoNext, videoResult, 'videoHoliday'], scenes.firstHoliday.choices[2]);
const taizhouHolidayAction = '我往泰州走，伴侣留在成都';
const huangdaoHolidayAction = '我回青岛黄岛，伴侣回昆山';
scenes.firstHoliday.actionLabels = { 0: huangdaoHolidayAction, 3: taizhouHolidayAction };
scenes.holiday.actionLabels = { 0: taizhouHolidayAction, 2: huangdaoHolidayAction };

for (const [id, pick, sourceId, sourcePick] of sharedActionResults) {
  shareActionResult(id, pick, sourceId, sourcePick);
}

export const entryGroups: [name: string, ids: string[]][] = [
  ["童年与小学", ["homeRadio", "playOutside", "textbook", "borrowPC", "submitCodingCampGame", "uniform", "pickupSchool", "schoolMeal", "mealAtSchool", "schoolSchedule", "waitAtSchoolGate", "renewAfterschoolCare"]],
  ["中学", ["artSchool", "schoolTrack", "migrantSchool", "blindHighSchool", "nearHighSchool", "chooseLanguageStudiesAfterContest", "examAccess", "examReturn", "artRide", "earlyExam", "tryContest", "undercut", "retrieveNovel", "highSchoolAfterExam", "studyForNovel", "planHighSchoolReentry"]],
  ["大学与深造", ["major", "collegeTime", "collegeChange", "applyLoan", "askInterpreter", "readHandout", "teachAfterStudyingInFudan", "delayCourse", "askAboutDiscontinuedCourse", "extendStudy", "reapplyAfterWorking", "afterPhD", "changeAdvisor", "gradExam", "abroadWork", "planMakeupStudyAfterSigning", "newYearShift", "selfTuition", "clubRole", "retakeClasses", "majorTalk", "leaveCollege", "assignInterpreter", "askGroup", "coverInterpreter", "commuteStudy", "accessibleGradExam", "coverPhd", "setDeliveryShiftLimit", "graduateWork", "firstCampusTrip", "stayAfterTransfer", "retakeAfterTransfer", "reviewBiology", "prepareRetakes", "explainRetake", "canteenJob", "weekendFlyers", "campusOrders", "campusRideFromStation", "askCampusDirections", "retakeMorning", "handInPhysicsWork", "askForPhysicsPaper", "sitLinearAlgebraExams", "coordinateClashingRetakes", "planAfterSchoolRetakes", "raiseGraduateExamTarget", "attendInstituteInterviews", "considerProductRoleAtHiringFair", "signProductRoleAfterInterview", "takeOpticsRetakeExams", "recordOpticsRetakeExperience", "sitCalculusFinalAfterMissedQuiz", "chooseStudyAfterRetakes", "jobAfterRetakeExam", "weighOffersAfterRetakeExam", "campusParcelOfficeClosed", "campusCheckInWithVolunteers", "uninstallCollegeGames", "campusFirstMeal", "chooseLiberalArtsCollege", "seekMoreInterpretingSupport", "listenToResearchPapers", "applyForDoctorateAfterPractice", "navigateCampusAfterDoctoralAdmission", "acceptDoctoralRoommate", "filmScreenReaderWithRoommate", "prepareForGraduateExamOnOneTry", "sendGraduateAwardHome"]],
  ["工作与转向", ["leave", "firstLayoff", "afterHometown", "hometownIncome", "signPublisher", "releaseSeveredSteel", "reusePrototypeForEchoPointNova", "launchGame", "payInternRent", "rentAfterHotelInternship", "backAfterIntern", "dontTellGrandma", "hometownBus", "secondLayoff", "exploreYoga", "writeAfterYogaTrial", "learnGame", "switchToUnityAfterDelisting", "portGame", "waitRelist", "relistGame", "launchOutage", "patchAfterEastshadeLaunch", "launchUpdate", "tryModel", "startBrand", "runway", "publish", "salesAfterDebt", "moveSalesJob", "restartBusiness", "quitAfterTenYears", "saveBeforeLeaving", "searchAfterQuitting", "acceptQuickOffer", "searchWhileEmployed", "leaveOrSearch", "budgetAfterFirstQuit", "organizeInWorkSearch", "takeNewJobOffer", "lookForWorkInShanghai", "interviewWeekForShanghai", "growIntoFoodPlanning", "takeMediaRoleInHuizhou", "returnToLocalNewsroom", "writePromotionForLocalRestaurant", "widenFreelanceJobSearch", "startWorkAfterOffer", "restartSearchAfterStaying", "learnNewJobFromRecords", "searchAfterShanghaiLayoff", "askPeersAfterMentorLeaves", "takeRenewedAuditOffer", "publishNextGameAlone", "maintainGameAfterSale", "hireAfterRestartingBusiness"]],
  ["日常与关系", ["reconnect", "reconnectAfterReply", "mountain", "mountainBusAfterWalking", "takeKitten", "catSurgery", "courseRefund", "postAboutCatsRecovery"]],
  ["伴侣与家庭", ["marriage", "firstHoliday", "parenthood", "careWork", "returnFromLeave", "pregnantCommute", "unexpectedBaby", "flexShift", "tryEarlierShiftAfterCare", "afterCeremony", "ceremony", "hideQuit", "holiday", "extraWeddingCost", "leaveAfterWedding", "quitForChild", "returnAfterCare", "hireAfterReturn", "takeDaycarePlace", "splitDaycareDropoffAndPickup", "sendChildToHalfDayCare", "settleNewNurseryAtDoor", "askTeacherAfterNurseryPickup", "takeChildHomeForNurseryNap", "grandparentsFirst", "rentForThree", "sendBackAfterRent", "separateChildcare", "leaveSharedCare", "returnSharedCare", "limitFamilySupport", "routeFamilyRequests", "acceptPartnerSalary", "splitHouseholdCosts", "replaceCitySitter", "changeLocalNursery", "tryOfficeNursery", "respondToDaycareRefundTerms", "describeSignedDaycareTerms", "settleNurseryRefundThroughMediation", "grandparentChangesCity", "interviewAfterChildcare", "acceptAgencyJobAfterChildcare", "signChildUpForLego", "studyBetweenChildcare", "takeInPartnersChildren", "shareHomeAfterHospital", "leaveConsultingForChildcare", "recordChildsCodingLesson"]],
  ["安家与两地生活", ["rentRoom", "mortgage", "debt", "twoHomes", "home", "tryDailyFromZhangjiakou", "settle", "addFamilyTripsAfterMove", "weekly", "moveReturnToMonday", "daily", "buyCarAfterPublicTransit", "weather", "rail", "pickup", "workFromHomeAfterTyphoon", "visits", "distance", "work", "waitForFridayRide", "buyCommuteCar", "negotiateCommute", "delayCommuteMove", "moveCloserToWork", "moveOutForRent", "commuteKeepOrMove", "moveAgainWithNewJob", "commuteAfterJobChange", "rebuildEastCommute", "shareSongjiangCar", "takeNextJobNearJingan", "buyInSongjiangAndReturnOnWeekends", "liveWithSpouseInJinshan", "rerouteAfterSijingClosure", "boardLineTwoAtXujing", "driveAfterDongjingWait", "walkFromCloserRoom", "findHomeForBoth", "busAfterFootPain", "getPickedUpAfterOvertime", "learnToCookAtHome", "stayInSharedRoom", "answerLandlordsMessage", "reportLateNightBanging", "meetSpareRoomTenant", "changeSpendingAfterCardDebt", "dividePayForDebt", "rentAgainAfterLandlordSells", "moveWithRoommateForSafety", "subletBeforeYunnan", "rentDirectAfterSickLeave", "closeSpendingAccounts", "leaveDiscountedBagInFavorites"]],
  ["照护家人", ["fatherCare", "neighborCare", "elderDay", "communityWard", "sortKeepsakes", "hireAide", "quitForCare", "noonJob", "family", "bringMotherToCity", "jobWithCareTime", "acceptRelativeCare", "bringMotherAgain", "siblingsNeedHelp", "hireSharedCareAide", "moveIntoCareCenter", "rehabAfterStroke", "learnFromCareVisits", "arrangeHomeDoctorVisit", "visitMotherAtCenter", "keepNearbyCareVisits", "visitAfterCloserCareMove", "visitFatherAfterCareIncident", "raiseMealConcernAtCareCenter", "askForHomeCareWorker", "studyLanguageWhileCaring"]],
  ["退休以后", ["retireClass", "latePartner", "elderTrust", "retireTeach", "stayAfterFactory", "teachFlute", "cubeRace", "signAfterFall", "chooseSinging", "startChoirAfterRetirement", "careHomeRoom"]]
];
// Each track enters its own recorded circumstances.
export const experiencePacks: Record<string, Pack> = {
  campus: {
    title: '第一次去外地报到',
    tracks: [['firstCampusTrip', '家人送到出发站还是送到学校', '一边有准室友同车，一边有哥哥能送到校。']],
    related: ['campusTime', 'campusMoney']
  },
  childcare: {
    title: '孩子还小，白天谁来带？',
    tracks: [
      ['quitForChild', '原来的帮手不能来了', '有人辞职自己带，有人在本地找人接手，继续上班。'],
      ['grandparentsFirst', '先让外公外婆在老家带', '产假结束要回上海，外公外婆能在山东照顾孩子。'],
      ['separateChildcare', '试着把带娃分工谈回来', '公婆已经承担大部分照料，孩子也依赖这套安排。'],
      ['acceptAgencyJobAfterChildcare', '带娃后重新求职，眼前这份录用接吗', '回老家带娃后连面近两个月，遇到一家急着招人的公司。']
    ],
    related: ['pickup', 'care']
  },
  chooseMajor: {
    title: '填志愿时，专业该听谁的？',
    tracks: [['major', '听家里的就业判断，还是自己保住想学的专业', '有人读了家里看好的专业才发现不合适，有人换学校保住建筑志愿。']],
    related: ['college', 'firstJob']
  },
  college: {
    title: '原专业越读越不合适',
    tracks: [
      ['retakeClasses', '重修和原有课程撞课', '重修和必修课撞在一起，有人两头赶，也有人提前找任课老师。'],
      ['collegeChange', '转系、重修，还是和家里谈退学', '有人还赶得上转系，有人得先处理挂科和学籍。'],
      ['stayAfterTransfer', '被调剂后，转专业资格不够', '必修课有没学过的化学，先留原系读，再面对是否退学。'],
      ['prepareRetakes', '补考没解决所有挂科', '一位学生逐门重修，最后一门机试没考好，带着做题记录去找老师。'],
      ['delayCourse', '大三还有一门专业课没修', '她考虑把这门课留到大四再上。']
    ],
    related: ['campusTime', 'school']
  },
  school: {
    title: '下一所学校去哪读？',
    tracks: [
      ['highSchoolAfterExam', '中考成绩不理想', '有人再读一年，有人去读私立，也有人请家里别再加钱。'],
      ['schoolTrack', '已经试读中职', '在能互转学籍的综合高中里，考虑留中职或申请回普高。'],
      ['migrantSchool', '随迁后卡在升学门槛', '有家庭留地备考，有人改去外地寄宿。'],
      ['homeRadio', '从村小读到高中', '同一家人从村小的课本，一路面对择校和接送。']
    ],
    related: ['college']
  },
  learning: {
    title: '想学的东西，眼下从哪儿找帮助？',
    tracks: [
      ['borrowPC', '想学编程，家里还没有电脑', '两名学生分别找到家里和学校的练习机会，后来各自参加了竞赛。'],
      ['examReturn', '竞赛不顺，要追回文化课', '有人把题目和疑问抄在一起，有人去问同学。']
    ]
  },
  pickup: {
    title: '孩子放学时，你还在上班',
    tracks: [
      ['pickupSchool', '请假接孩子还是报晚托', '学校有些日子提前放学，家里要填上放学与下班之间的空档。'],
      ['careWork', '重新安排大人的工作', '有人先辞职，有人等伴侣到岗后再调整，还有人找朋友合伙。'],
      ['flexShift', '返岗后赶不上接孩子', '有人赶在放学前下班，有人把孩子托管到六点以后。'],
      ['waitAtSchoolGate', '托管结束，最后一个孩子还没人接', '五点半过了，校门口只剩最后一个孩子的家长还没到。'],
      ['renewAfterschoolCare', '上过晚托，新学期还继续报吗', '妈妈下班常赶不上放学，新学期决定要不要继续报社区晚托。']
    ],
    related: ['childcare']
  },
  schoolLife: {
    title: '孩子在学校遇到一件小事',
    tracks: [
      ['uniform', '校服小了，去哪换一套', '学校循环驿站和同校家长群，各有家长用过。'],
      ['schoolMeal', '学校午饭有不能吃的东西', '回家吃、领专餐和请长辈送饭，各自依赖什么条件？'],
      ['retrieveNovel', '小说被收走，什么时候找老师', '有人下课立即去找老师，有人事后找班主任。']
    ]
  },
  haircut: {
    title: '夏天头发太厚，剪短里面一层吗？',
    tracks: [
      ['undercut', '把下面一层头发剪短', '扎起来还是热，又想放下头发时保持原来的样子。']
    ]
  },
  access: {
    title: '教材和考场不方便用时，怎么开口？',
    tracks: [
      ['blindHighSchool', '从特校到外地读高中', '继续上学以后，课件读屏又遇到障碍。'],
      ['askInterpreter', '开学后手语翻译没跟过来', '从开口申请，到分配有限的翻译时间。'],
      ['examAccess', '考试便利要怎么申请', '两位考生面对的政策和能获得的信息不同。'],
      ['commuteStudy', '上班备考，还得确认考场怎么安排', '先挤出复习时间，再为普通试卷读不了找办法。']
    ]
  },
  campusMoney: {
    title: '学费和生活费从哪来？',
    tracks: [
      ['applyLoan', '先申请助学贷款', '收到录取通知书后申请助学贷款，后来除夕也在打工。'],
      ['canteenJob', '先在校内做兼职', '从食堂、周末发传单做到在校园论坛接单。']
    ]
  },
  campusTime: {
    title: '大学的晚上和周末留给什么？',
    tracks: [['collegeTime', '去看社团招新，或把时间留给游戏', '学校在招社团新人，没课的晚上和周末都由你自己安排。']],
    related: ['college']
  },
  furtherStudy: {
    title: '还要再读几年书吗？',
    tracks: [
      ['gradExam', '上班以后准备考研', '有人下班去图书馆，有人辞职后用白天备考。'],
      ['afterPhD', '直博转硕后的下一步', '有人沿着实习经历找工作，有人换课题或导师再申请。'],
      ['changeAdvisor', '换导师没谈成', '找学院沟通和回头与导师谈，各有现实条件。'],
      ['extendStudy', '申请遇阻，延毕还是先毕业', '有人留校补课，也有人毕业工作后重新申请。'],
      ['coverPhd', '读博延期，补助也停了', '一位当事人需要同时补研究之外的家庭开支。']
    ]
  },
  firstJob: {
    title: '离开学校，第一份工作去哪找？',
    tracks: [
      ['abroadWork', '海外毕业，留在当地还是回国', '手上的当地作品和在国内找专业对口岗位是两种不同起点。'],
      ['graduateWork', '靠什么让第一家用人单位认识你', '有人带着所学专业去找设计岗位，有人用做过的内容作品求职。']
    ],
    related: ['chooseMajor', 'career']
  },
  career: {
    title: '原来的工作走不下去了',
    tracks: [
      ['firstLayoff', '部门被撤，还有转岗机会', '有人拿补偿离开，有人转到原公司其他岗位。'],
      ['afterHometown', '家乡做过一份工作以后', '有人靠公交在邻区上班，有人重新去北京找机会。'],
      ['hometownIncome', '回县城以后换种收入来源', '有人准备考公，有人开始拍房屋改造视频。']
    ],
    related: ['jobGap', 'creation', 'debt']
  },
  jobGap: {
    title: '没有下家就辞职，后来怎么找工作？',
    tracks: [
      ['leaveOrSearch', '第一次想主动换工作', '有人先辞职再找，有人留着工资边工作边面试。'],
      ['quitAfterTenYears', '在幼儿园干了十年才辞职', '第一次辞职时没有下家，也没拿到补偿。后来再换工作，她给自己留了一笔储备。'],
      ['searchAfterQuitting', '有一些积蓄，辞职以后慢慢找', '家里能搭手。连续投了两个月简历后，等来了一个自己还没把握的机会。']
    ],
    related: ['career', 'creation']
  },
  creation: {
    title: '想做作品，这份工资还留不留？',
    tracks: [
      ['leave', '工资与想尝试的事同时摆在眼前', '晚上做游戏、接到邀约才离职、先离职学舞。'],
      ['runway', '固定工资已经停了', '有人靠家人补生活费，有人用午间两小时接活。'],
      ['tryModel', '去北京试模特，后来考虑做品牌', '十八岁时离开培训班去北京，后来带孩子时又想做自己的品牌。']
    ],
    related: ['games']
  },
  games: {
    title: '怎样把独立游戏发出去？',
    tracks: [
      ['signPublisher', '收到发行邀约，要不要签', '一位开发者签了约，另一位拒绝了邀约。'],
      ['launchGame', '上线时哪些事自己做', '两支团队分别自发和交给发行方，随后碰到不同的上线问题。'],
      ['learnGame', '从下班做手机版开始', '白天上班，晚上在家自学。做出 iOS 版后，他还想把游戏搬到其他平台。'],
      ['publish', '有了能玩的版本，谁来发出去', '接下来要开商店页、做宣传，还要考虑把游戏搬到其他平台。']
    ]
  },
  debt: {
    title: '现在的收入还不上欠款',
    tracks: [
      ['debt', '找家里商量或换到销售岗位', '有人开口请父母帮忙，有人改做销售，希望多挣些钱。'],
      ['salesAfterDebt', '公司已关停，从销售重新开始', '新的销售底薪只有五千，眼前的欠款还得周转。'],
      ['dividePayForDebt', '工资到了，还款前先留多少生活费', '几张信用卡还欠近五万，月初先决定怎么把生活费和还款分开。'],
      ['closeSpendingAccounts', '降额也没管住花钱，卡还留着吗', '一张常用七年的信用卡，账单结清后决定要不要注销并关掉信用账户。'],
      ['leaveDiscountedBagInFavorites', '收藏的二手包降价了，现在买吗', '生活费和还款已经分开，心仪的二手包双十二又便宜了两百。']
    ]
  },
  marriage: {
    title: '婚礼和领证怎么安排？',
    tracks: [
      ['marriage', '仪式和登记先做哪一步', '一对先领证，另一对已经安排了婚礼，登记还在商量。'],
      ['extraWeddingCost', '婚前突然要追加费用', '婚事的钱已经凑过一轮，五金又要加三万元。']
    ],
    related: ['holiday', 'household']
  },
  holiday: {
    title: '两边家都想团圆，除夕去哪？',
    tracks: [
      ['firstHoliday', '两边父母都等着，除夕去哪家', '有人带双方父母一起过，也有人各回各家，或轮流回一边。'],
      ['holiday', '过年回哪家，把值班和路程一起算', '两边父母住在不同地方，需要把值班、路程和长辈安排放在一起看。']
    ]
  },
  parenthood: {
    title: '还沿用当初的生育决定吗？',
    tracks: [
      ['parenthood', '相处几年以后，要不要再谈一次', '有家庭已经开始安排两个人以后的照料，也有人遇到变化后重新考虑。'],
      ['unexpectedBaby', '意外怀孕，先怎么开口', '对原来没打算生的一家人，此刻有一个要先说出来的变化。']
    ],
    related: ['pregnancyWork']
  },
  pregnancyWork: {
    title: '怀孕和返岗，怎样跟工作安排接上？',
    tracks: [
      ['pregnantCommute', '怀孕了，上班路还是很长', '有人离开了原岗位，有人继续坐巴士通勤。'],
      ['returnFromLeave', '返岗了，公司没有母婴室', '有人在车里挡住车窗，有人借用闲置会议室。']
    ],
    related: ['childcare', 'pickup']
  },
  household: {
    title: '家里的钱，谁来管、谁来出？',
    tracks: [
      ['acceptPartnerSalary', '伴侣的工资怎么管', '有人先收下伴侣的工资，有人各自留卡，每月另交家用。'],
      ['limitFamilySupport', '工作几年一直替家里兜账', '先收紧持续给付，婚后再决定由谁回应父母的请求。'],
      ['mortgage', '每月房贷有压力，手边有什么能用', '两户分别有可动用的积蓄和空着的一间房。']
    ]
  },
  renting: {
    title: '手头的钱只够租一间房',
    tracks: [
      ['rentRoom', '预算有限，住哪里合适', '有人租合租房的主卧，有人住进房东家的次卧，也有人多付钱住到地铁旁。'],
      ['payInternRent', '外地实习遇到短租涨价', '有人多付五百住下来，有人换了家酒店。']
    ],
    related: ['moveForCommute', 'commute']
  },
  moveForCommute: {
    title: '为了房租或通勤，要不要搬家？',
    tracks: [
      ['commuteKeepOrMove', '每天换几趟车，房子搬不搬', '有人多付房租搬近公司，有人留在原处，只换了去地铁站的交通方式。'],
      ['negotiateCommute', '新工作离家远，先谈薪再决定', '还在考虑试用期的风险。后来通勤一个多月，重新算了一次账。'],
      ['moveOutForRent', '市区房租太贵，搬到房山去', '已经在市区租了两居，想用更长的通勤换下每月一笔开支。']
    ],
    related: ['renting', 'commute']
  },
  commute: {
    title: '家和工作隔着一座城',
    tracks: [
      ['home', '今晚在工作地睡，还是赶回家', '北京上班，伴侣和孩子住在张家口。'],
      ['weekly', '周末在家，哪天返程', '周一要回北京打卡，提前走和凌晨走都有代价。'],
      ['daily', '每天往返，买车还是搭高铁', '两人在深圳上班，孩子和老人在惠州。'],
      ['twoHomes', '同时付房租和房贷，还能撑多久', '原来的房子在外地，暂时在工作地租住。'],
      ['rail', '能赶上的晚班车变少了', '有人改成部分日期开车，有人改搭普速列车。'],
      ['visits', '异地伴侣，这周谁去见谁', '北京到石家庄，一边有工作应酬，一边在备考。'],
      ['family', '跨城生活后由谁照顾家人', '一户考虑接孩子到工作地，一户需要照顾留在家里的老人。'],
      ['work', '保住工资，还是把傍晚拿回来', '一位换到准点下班的岗位，一位回机会更多的城市上班。'],
      ['settle', '住久了，是否在工作地再安家', '两户家庭手上有不同的住所和购房机会。']
    ],
    related: ['care', 'renting']
  },
  care: {
    title: '家里有人需要长期照护',
    tracks: [
      ['siblingsNeedHelp', '兄妹已经轮班，家人需要外援', '有人和兄妹分摊护工费，有人把母亲送到照护专区。'],
      ['neighborCare', '从请邻居看一眼开始', '父亲还能在家走动，你白天得上班，邻居暂时能搭把手。'],
      ['fatherCare', '父亲失能后，收入怎么保', '有人辞职接零工，有人留在原岗位，自己安排陪护。'],
      ['bringMotherToCity', '把母亲接到工作的城市', '跨城照护怎样改变选工作、请亲属帮忙和后续安排。'],
      ['elderDay', '固定日托，还是临时找人替几天', '两家能用到的附近服务和接送时间不同。']
    ],
    related: ['elder', 'goodbye']
  },
  retirement: {
    title: '退休后还想学点什么',
    tracks: [
      ['retireClass', '给自己找第一堂课', '社区学习点、院内魔方课和零基础学琴。'],
      ['chooseSinging', '听过好几门课，在哪个班留下', '一位退休学员逐一体验以后做出选择。'],
      ['retireTeach', '已经会一门手艺，想教出去', '社区学堂兼职和参加学校志愿社团。'],
      ['stayAfterFactory', '随厂搬家后，退休还留不留在这里', '同一位当事人留在原地，后来在邻里间继续练和教葫芦丝。']
    ]
  },
  elder: {
    title: '独自住，以后需要帮忙怎么办？',
    tracks: [
      ['elderTrust', '现在已有帮手，要谈正式托付吗', '有人平时靠紧急联系人，有人先和亲属、社区律师商量。'],
      ['careHomeRoom', '八十岁独居，照护怎么安排', '两位独居长者分别选择入住机构及留在家里。'],
      ['latePartner', '有了新伴侣，怎样安排共同生活', '先合住与登记分别涉及亲友、收入或住房的安排。']
    ]
  },
  goodbye: {
    title: '家人重病和告别时，有谁能搭手？',
    tracks: [
      ['communityWard', '在家和医院之间来回，想换个照护安排', '两家人分别联系社区病房和能上门的家庭医生。'],
      ['sortKeepsakes', '亲人的东西还放在原处', '到了告别以后，另一位家属请人帮忙一起整理。']
    ],
    related: ['care']
  },
  reconnect: {
    title: '怎么和多年没见的同学重新联系？',
    tracks: [
      ['reconnect', '从一条生日消息或婚礼邀请开始', '两位当事人借着当下不同的机会，主动开了口。'],
      ['reconnectAfterReply', '已经重新聊上了，还要继续联系吗', '两位当事人重新聊过之后，一位保持往来，一位渐渐停下。']
    ]
  },
  outing: {
    title: '去爬泰山，行程里要不要排索道？',
    tracks: [['mountain', '泰山下山怎么走', '有人提前做好打算，也有人遇到修路和排队后改了路线。']]
  },
  pet: {
    title: '捡到小猫以后，怎么把它养下来？',
    tracks: [['takeKitten', '遇到还没断奶的小猫', '有人把小猫接回家养，有人先照看，再帮它们找领养。']]
  },
  courseRefund: {
    title: '报了课想退，分期怎么办？',
    tracks: [['courseRefund', '上了一部分课想退费，学费办了分期', '两位学员分别面临停止分期还款与要求履行七日退款承诺。']]
  }
};
export const choiceConditions: Record<string, string[]> = {
  gradExam: ['白天要上班，主要靠下班后和周末。', '毕业三年，想过边工作边备考，但一直没找到合适的办法。'],
  twoHomes: ['深圳城中村每月租金两千八，惠州房贷六千。', '已经摇到了深圳车牌，惠州的房子也能入住。'],
  reconnect: ['六年没有联络，正好遇到对方生日。', '毕业后五年没有联络。婚期已定，你从其他同学那里问到了室友的号码。'],
  afterPhD: ['已经做过实习，也在准备硕士答辩。', '打算换研究方向，需要重新找合适的项目。'],
  courseRefund: ['课程费用还在分期，退课与还款是两件要处理的事。', '机构给过七日内退款的承诺。'],
  examReturn: ['停课备赛后回到高三，需要整理积下的错题和疑问。', '回到课堂后，化学和物理的进度没能马上追回来。'],
  migrantSchool: ['父母仍在现居城市工作，可备考当地中高职。', '家里能联系浙江民办寄宿学校。', '户籍在江西，可以回去住校，父母仍在上海工作。'],
  changeAdvisor: ['原导师提出退学，还有学院可以继续沟通。', '暂时找不到愿意接收的新导师。'],
  launchGame: ['团队自己控制上线时间，可以外包公关和移植。', '让合作方协调发行，部分渠道工作由对方负责。'],
  uniform: ['天冷了，学校有循环驿站，午休可以过去找冬装。', '快开学了，学校的家长群里会有人转让旧校服。'],
  pickupSchool: ['原来每周一提前放学，主管还能商量。', '没有老人能来接，家里要另付晚托费用。'],
  elderDay: ['白天要有人接手，夜里仍能把老人接回家。', '你有几天要住院检查，家里需要临时替手。'],
  retireClass: ['家门口就有老年大学学习点。', '腿脚不便，养老院里的课程可以就近参加。', '家里需要照护的时间松下来，有零基础班可报名。'],
  retireTeach: ['社区学堂在招兼职老师，需要先面试。', '已有志愿队，可以跟校内老师一起带社团。'],
  publish: ['《中华一商》先上了手机平台，已有发行方来谈 Steam 版。', '团队能安排发布，公关和移植可以委托伙伴。'],
  marriage: ['先把登记办好，婚礼的形式还可以商量。', '仪式已在安排，登记日期还需要两个人谈。'],
  home: ['在北京有出租屋，工作日晚上见不到孩子。', '家住张家口，原来付房租的开支可以挪给车票。'],
  weekly: ['周一要在北京打卡，原来周日下午就返程。', '想多陪家人一晚，赶周一凌晨的车。'],
  visits: ['周五下班后能从北京西站出发，周日得回来。', '伴侣周五上午能出发，自己还有工作和应酬。'],
  weather: ['那次是大雪，原定车次停运，得提前安排。', '另一次遇暴雨，凌晨按计划出了门，途中陆续遇到停运。'],
  work: ['你每天从深圳回惠州，新岗位近些，五点能走。', '你能回北京带新项目，伴侣仍住石家庄。'],
  distance: ['依旧保持回台州的频率，另外留一趟全家出门。', '工作日各住一地，白天在上海的事可以当天说。'],
  sortKeepsakes: ['家里还没有细分过父亲留下的物品，有整理师能上门帮忙。', '母亲的旧物一直放在原来的房间，你和父亲都怕提起会让对方伤心。'],
  clubRole: ['做了两年社团事务，新会长在路上叫住你，请你接任副会长。', '大学前三年，社团常有活动，你原来的学习计划没能按时做到。到了大四，你得重新安排课余时间。'],
  planMakeupStudyAfterSigning: ['在神户学经济，用短视频经验签下了美妆公司的岗位。大阪有学校教你想学的妆造。', '秋招和备考同时进行，你一开始在面试里说考研优先。到第四轮面试，眼前是毕马威杭州分所的工作机会。'],
  restartBusiness: ['债务已结清，原公司换了管理。你积累了一些客户，有人愿意做技术合伙人。', '做蓝牙耳机创业不顺，你回到消费电子行业上班。还完重整计划要求的借款本金后，账户只剩五百元左右。'],
  reconnectAfterReply: ['大学时认识的人开始在 Instagram 发来音乐视频，你们发现仍喜欢相似的音乐。', '你主动找回一位大学同学，聊过以后发觉如今很难接上她常聊的话题。'],
  firstHoliday: ['你们都是独生子女。你的父母住青岛黄岛，丈夫老家在江苏昆山。', '你们刚领证。伴侣家在邯郸有祖宅，他提议你和父母一起过去。', '你和丈夫婚前约好一年轮一家，第一年去了他家。第二年婆婆想让他再回去。', '你的父母在泰州，伴侣的父母在成都。恋爱时，你们就谈过怎么分别回家。'],
  holiday: ['你的父母在泰州，伴侣的父母在成都。恋爱时，你们就谈过怎么分别回家。', '你们刚领证。伴侣家在邯郸有祖宅，他提议你和父母一起过去。', '你们都是独生子女。你的父母住青岛黄岛，丈夫老家在江苏昆山。', '你和丈夫婚前约好一年轮一家，第一年去了他家。第二年婆婆想让他再回去。'],
  quitForCare: ['护工已经到家，父亲有些事还是等你回家才肯让你帮忙。晚上也需要人起来照看。', '你们家有四位子女可以轮班，也能请一名护工帮忙。'],
  mealAtSchool: ['长辈已经送过一段时间。老师来电说，食堂可以给皓皓单独准备不裹面粉的菜。', '学校能提供无麸质午餐，你也可以让孩子带饭。那次试餐拿到的是两份水果和一小包葵花籽酱。'],
  extendStudy: ['你学软件工程，想跨专业读统计。疫情期间出国申请遇阻，还需要补相关课程和研究经历。', '你学自动化，拿到英国硕士的有条件录取，但到本科毕业时仍没有达到雅思要求。'],
  unexpectedBaby: ['你和伴侣异地，工作常出差，原先没有生育计划。', '你和男友原先有避孕。在家测了试纸，结果超出两人的预料。'],
  acceptPartnerSalary: ['在一起第三年，伴侣主动提议让你代管工资。你自己的收入够日常开销。', '你想知道丈夫有多少收入，也要留出日常家用。'],
  pickup: ['在深圳两处上班，晚上要一起开车回惠州。一方还要接驳地铁。', '你想让下班时间和回家路线配合上，手里有一个准点下班的岗位可以换。', '你和妻子只有一辆车。换工作后办公室离家约四十二公里，连着每天骑全程，到周四就已经很累。'],
  mountain: ['和同学出游，想省下索道钱。', '从外地来，已经留出了上下山的索道预算。', '你原本想从东门下山，遇到修路走不通。回到来时的路，索道还要等约两小时。'],
  nearHighSchool: ['女儿中考考了全县第一。你们想给她多留些时间休息和做自己想做的事。', '你的综合成绩排到年级二十多名，获得了杭四中保送名额。父亲原想让你冲家附近的杭高，你却想住校。'],
  communityWard: ['你和家人每天带母亲往返急诊和家，母亲的疼痛仍需要照护。当地有社区安宁疗护病房。', '母亲频繁往返医院，希望留在家里。你们愿意照顾她，但缺少护理经验。昆山当地有能上门评估的家庭医生。'],
  cubeRace: ['在养老院练了近半年，七十七岁时能复原三阶魔方。院里的队伍准备参加南京的比赛。', '老伴在社区教小朋友忙不过来，你主动学了魔方。'],
  borrowPC: ['你在天津，表哥淘来一台旧电脑，你们常在他家一起玩。', '你在云南沧源读五年级，家里没有电脑，学校有机房和创客兴趣小组。'],
  readHandout: ['你拿到的有些材料可以自己转成文本，有些只能请同学口述。', '你在复旦读社会工作硕士，可以提前联系授课老师，有同学能帮你转换图表。'],
  publishNextGameAlone: ['旧作曾因发行商违规操作下架。旧作回归后，新作也已做完。', '你的首作由 Square Enix 发行，没能收回成本。下一款只有早期原型，还没有团队。', '你的团队上一款游戏《波西亚时光》由 Team17 发行，主机版更新曾延期。续作《沙石镇时光》已在 Steam 开放抢先体验。'],
  sendBackAfterRent: ['两边老人轮流帮带了半年，三代同住的房租和生活费都涨了。外公外婆仍能在山东照顾孩子。', '你和伴侣都在宜昌上班，帮带孩子的岳母农忙时要回老家。你工作的医院在门诊楼旁开了托班。'],
  acceptQuickOffer: ['辞职后找了两个月，投递和面试大多没有回音。现在这家公司面试后就录用了你。', '你找想做的工作找了一年左右，也投了门店。直到面试末尾，对方才说实际时薪约 12 美元，低于广告的约 16 美元。', '做技工学徒被裁后，你待业超过一年。对口岗位给了几天答复时间，但要搬去几小时车程外的小镇，公司不给搬迁补助。', '你被裁后还没找到工作。这家公司面试当天就来电录用，最多给 24 小时考虑，手头还有其他面试。'],
  delayCommuteMove: ['眼下还在试用期，从原住处去公司要先坐摩的，再换地铁。', '你在上海租住三年，收到苏州的录用时，离入职还有五天。'],
  ceremony: ['双方父母几次提起婚礼，两人愿意办一场简化的聚会。', '两人原本就没打算办婚礼，还是想把领证过程记录下来。', '你和伴侣要付装修和蜜月的开销，手里的钱要在几件事之间分配。'],
  campusParcelOfficeClosed: ['西安交大当晚快递站已经关门，校园封闭，出不了校门买被褥。', '晚上七点半到江苏大学。当地还能取件，但你不认识路，也难搬动寄来的物品。'],
  flexShift: ['送完孩子才能开工。服装厂有一个能提前离岗的灵活班组。', '你的孩子三岁，已经上幼儿园。你准备到化妆品公司返岗，有延时托管可用。'],
  sendGraduateAwardHome: ['研二拿到两万元奖金。补贴和助学金够你生活，弟弟也要交学费。', '你拿到的是研究生国家奖学金。安全井盖设计已经有原型，此前因为缺钱和测试渠道停了下来。'],
  leaveCollege: ['你曾和父亲谈过退学，家里起初不同意。你回去念到大三下，仍想离开管理专业。', '你被调剂到学前教育，大三决定转向。原专业的实习还要完成。'],
  firstLayoff: ['互联网公司的研究部门整体被裁，有两个转岗名额，公司也提供离职补偿。', '原部门已经撤销，公司里有一份和原工作不相关的岗位可以接手。'],
  payInternRent: ['在杭州只租三个月，房东把月租从一千提到一千五。你手里有上一份实习攒下的钱。', '在广州实习，和室友按月住一间酒店标间。酒店把月租从三千九提到四千五。'],
  takeKitten: ['两名学生送来一只还走不稳的小猫。', '流浪母猫在院子里生了五只，你可以先照看这窝小猫。'],
  pregnantCommute: ['怀孕初期已有身体不适，复诊时医生让你停下来休息。', '从深圳龙岗去南山上班，有一条经过多个区的高快巴士线路。'],
  careHomeRoom: ['你希望吃穿方便些，也不想让女儿操劳。院里有单间可住，你能预付两年的费用。', '两个儿子都在外地。邻居曾帮你叫过急救，青岛当地可签约居家养老服务。'],
  jobAfterRetakeExam: ['你的英语离报考专业的分数线差一分。春招已开始，校就业中心还开着求职群。', '你第一次考川大失利，写毕业论文时重新明确了自己想做语言文字研究。'],
  leave: ['你下班后在做手机游戏。', '已有小编剧邀约，辞职会失去前台的固定工资。', '电商工作做了一年多，想先留时间学街舞。'],
  rail: ['原来五点半下班，还能赶上六点半那趟。现在合适的晚班车只在周五和周日开。', '从十堰去襄阳，还有能赶上上班的普速车。'],
  schoolTrack: ['你体验过数字媒体，文化课成绩不够理想。', '在旅游专业试读一周，发现专业课没跟上。'],
  examAccess: ['你事先了解到当年可以申请考试便利。', '你还没有收到过关于延时申请的信息。'],
  abroadWork: ['手里有在日本做过的美妆内容。', '在英国纽卡斯尔大学毕业，准备回国就业。'],
  afterHometown: ['隔壁城区有岗位，还能坐跨市公交。', '两次国考没通过，重庆的过渡工作又占了休息和备考时间。你以前在北京工作过。'],
  rentRoom: ['刚辞职，身边有能一起分摊的固定室友。', '病休期间收入少了，房东有空出来的次卧。', '工作常要出门跑采访，回家还得有地方写稿。'],
  mortgage: ['手里能拨出一笔积蓄。', '收入不稳，家里有一间空着的次卧。'],
  debt: ['父母还有可能帮你一起处理欠款。', '你可以转到销售岗试着提高收入。'],
  careWork: ['外婆膝盖不好，伴侣能四点半下班。', '你们已经试过轮班，也有老人能帮上一阵。', '你应聘的新学校要求早上六点半到岗，和送孩子上学的时间冲突。'],
  latePartner: ['你曾常去相亲角，后来认识了现任男友，两人愿意一起生活。', '你还有店在经营，也有打算留给女儿的房子。'],
  elderTrust: ['前妻是紧急联系人，平时有社区志愿者上门。', '亲属愿意一起谈，社区律师可以帮忙。'],
  hometownIncome: ['你还能留在县城准备考试。', '手里有一间可以动手改造的老房，可以试着接拍摄商单。'],
  signPublisher: ['合同写明交付失败会失去知识产权。', '你之前把试玩片段发到了网上。'],
  returnFromLeave: ['你开车上下班，车里有遮光布。', '平时多在卫生间里站着泵奶。年底放假前，会议室刚好空了出来。'],
  highSchoolAfterExam: ['差了一分，家里付不起额外择校费。', '家里凑得出私立高中的学费。', '离目标差五分，打听到的费用临时涨了。'],
  retrieveNovel: ['书是借来的，收书的人是班主任。', '刚下英语课，收书的老师还没有走远。'],
  major: ['父亲把毕业找工作放在最前面，建议选管理。', '你想学建筑，最中意的学校当年在本省只招一人。'],
  graduateWork: ['你读建筑，能先找专业对口的岗位。', '课堂外做过内容，有可以拿出去展示的作品。'],
  runway: ['家人能帮忙承担一段时间的开销。', '你白天还要照料父亲，只有中午能挤出时间。'],
  parenthood: ['你们已经开始想以后两个人怎么养老。', '你原先决定不生，伴侣尊重你的决定。母亲和爱犬后来相继离世。'],
  family: ['你们有条件把孩子接到工作的城市。', '需要照料的老人仍住在原来的家。'],
  settle: ['工作的城市有购房机会。', '你们在家人生活的城市已经有了住所。'],
  growIntoFoodPlanning: ['你在惠州本地美食号做小编，能在同一个团队转做内容策划。', '离开西点师岗位后，你进了家乡的美食号。北京有一个更大的美食账号可去。'],
  takeNextJobNearJingan: ['你们在松江租住，眼下两家公司离得近。你有机会换到静安寺附近。', '你曾从朱泾镇长途通勤，也在市区租过房。结婚后，希望和伴侣一起生活，能在金山找工作。'],
  takeOpticsRetakeExams: ['你已经选上了光学和原子物理重修班，能照常参加期中和期末考试。', '你在重修单变量微积分时缺了一次小测，可以向老师说明这一次的情况。'],
  respondToDaycareRefundTerms: ['长沙。你想退出已预付的托班，园方要求签协议才办退费。', '宁波。孩子不到三岁，报名的机构两个月后停班。同班还有十三位家长遇到同样的问题。'],
  takeDaycarePlace: ['你已经返岗，住家育儿嫂每月九千二。家附近的托班刚空出一个学位。', '上海。居家办公时你看到了育儿嫂的照护方式，解封后想换人。家里能请钟点工，也能由你辞职亲自带。'],
  planAfterSchoolRetakes: ['大三重修了好几门课程。你想把补回来的专业知识用到考研上。', '挂过的四五门课中，有些补考，有些重修。你手里有项目和实习经历，秋招已经开始。'],
  settleNewNurseryAtDoor: ['厦门。你和丈夫都在上班。孩子第二天在门口哭，老师能在门口一起安抚。', '孩子插班后连续两周进园都哭。你有时间陪伴，园方同意你进教室待三个半天。'],
  visitAfterCloserCareMove: ['父母搬到了北京亚运村。父亲担心离开熟悉的环境，弟弟答应常来。', '你母亲从医院转入了较近的疗养院。院方组织了家属会议，你可以找各岗位人员直接谈。'],
  learnNewJobFromRecords: ['你在上海换到更复杂的业务，可以翻看中台组之前的工作记录。', '你第一份开发工作做了七个月。现在用的技术不同，团队安排了带教，也能结对上手。'],
  rerouteAfterSijingClosure: ['你住泗泾，还没出门。网上叫车排队的人很多，丈夫能送你去徐泾东。', '你住洞泾，已经提醒同事改路线。现在还在等车，家里也有车可开。'],
  lookForWorkInShanghai: ['从杭州的服装电商公司离职后，你靠积蓄度过空窗，想去上海找工作。', '你从蛋糕品牌离职。家乡惠州，有一个做本地美食的公众号在招小编。'],
  restartSearchAfterStaying: ['你在广州留任时，希望接到更多产品工作。过了几个月，手里大多还是临时定制需求。', '你接受原事务所的加薪和奖金，第二年升到主管，离之前收到的经理岗还有一步。'],
  findHomeForBoth: ['搬去和伴侣同住后，上班又要花一个小时左右。你们想找一处兼顾两个人上班的住处。', '在郑州，孩子出生后老人也来帮忙。你们能租到更大、房租略低的房子，代价是离市区更远。'],
  shareSongjiangCar: ['你们在松江租房，两家公司离得近，可以一起开车上班。', '你和丈夫住在松江泗泾。你去陆家嘴上班，开车容易堵，平常坐地铁。'],
  coordinateClashingRetakes: ['到了大三，新课要上，八门旧课也得补。课时撞了，还能先和老师商量。', '你在中科大重修光学和原子物理，课表上的班都撞课。当年有个性化选课。'],
  hireAfterReturn: ['复工后，你们夫妻白天都要上班，熟人愿意介绍一位住家育儿嫂。', '厦门。你重新上班后，试用期赶上婆婆回老家，你和丈夫要商量谁请假带孩子。转正后，你们决定找幼儿园托班。'],
  changeLocalNursery: ['北京。送了三个多月，你开始担心清洁和用餐。小区底商有另一家托育中心。', '长沙。你已预付半年，几次接孩子回家后发现受伤，向老师问不到明确答复。'],
  visitMotherAtCenter: ['母亲住在双福街道的照护专区，离你们上班的地方都不远，可以过去陪她参加活动。', '父母都住在北京城外，往返探望花时间，照护费用也在涨。你和弟弟能一起看新机构，也等到了两个床位。'],
  retakeMorning: ['你已经大三，八门重修得跟新课一起排。早到教室，可以先放书再自习。', '你大一挂了六七门，大二还要照上原专业的课。身边有能帮忙的室友。'],
  moveAgainWithNewJob: ['换工作后收入增加，你还能在新公司附近租一间房。', '现在住处离公司约二十分钟。要是搬去和伴侣一起住，你得走更远的路上班。'],
  takeNewJobOffer: ['在职准备约两个月，拿到几份录用，手里有一份自己更想接的工作。', '第一份工作期间请假面试，拿到一份外部录用。对方公司规模较小，原公司负责人愿意跟你谈待遇和工作内容。'],
  returnAfterCare: ['你全职带娃两个月，积蓄快见底，前领导正好发来返岗邀请。', '你在孕期离职，家里少了一份收入。同学能提供线上兼职，家人希望你继续亲自带。'],
  replaceCitySitter: ['北京。育儿嫂带了两个月，隔壁单元的日托能立即接收。', '长沙。你复岗后请邻居带了一个月，孩子醒来时看护人却不在。外婆能从湖北来救急。'],
  handInPhysicsWork: ['北大物理重修。开学已向老师说明冲突，期末前积下作业要交。', '中国科大线性代数重修。该班有录像，不点名且不强制交作业，周五有空。'],
  budgetAfterFirstQuit: ['从杭州离职后，你手上有几万元积蓄，想去上海找工作。', '在青岛主动不续合同后，你已经找了三个月工作。朋友能介绍线上写稿。'],
  commuteAfterJobChange: ['北京。你原来保留了合租住处，只换了接驳方式。公司拖欠工资两个月，你随后找到新工作。', '上海。你住金山，靠公交和地铁到杨浦上了一年左右的班。辞职后，丈夫能和你一起搬。'],
  hireSharedCareAide: ['成都。四兄妹轮班，母亲脑梗后卧床。2018 年第一笔现金待遇到账，护工每月要三千二。', '邢台。你和哥哥轮流照料卧床的母亲，长护险已通过评估和公示，可以用定点上门服务。'],
  moveIntoCareCenter: ['重庆。兄妹按月轮照。新看的专区离单位近，三人能分担三千多元月费。', '北京。你和妹妹按周轮照。合适的公立机构排队时间长，有一家评估后报价每月一万两千多元。'],
  quitForChild: ['孩子出院后婆婆和育儿嫂都离开，夫妻先请了几天假，外婆也来不了。', '北京。奶奶突然住院，外公外婆还没退休，小区附近有家政公司。'],
  retakeClasses: ['西南石油大学。八门待重修，到了大三，应修课程也要上。', '北京大学。物理没通过，次年有重修机会，选课时段撞上了。'],
  leaveOrSearch: ['在杭州的第一份工作做了近两年，有几万元积蓄，想去上海找新机会。', '第一份工作做到第八个月，已有一些项目经历，希望求职期间保留这份收入。'],
  commuteKeepOrMove: ['住在昌平的合租房，往返约两个半小时，可以多付七百元换间更小的房。', '在东五环附近合租，望京公司附近房租偏高，到地铁站的接驳方式还能换。'],
  siblingsNeedHelp: ['成都。母亲脑梗后卧床，四兄妹已轮照约两年，当地有长期照护险试点，需要上门评估。', '重庆。三兄妹边工作边按月轮班，母亲有认知障碍，已数次走失。'],
  collegeTime: ['你住在混合寝室，室友们的课表常常错开。', '什么时候去教室，已经可以自己决定。'],
  collegeChange: ['大二下已错过本校申请窗口，父亲还没答应退学。', '学校仍有转系窗口，符合条件时可以递申请。', '大二挂了八门，原学籍还有重修机会。'],
  schoolMeal: ['午间能离校回家。', '食堂已经开设专餐窗口。', '有住得近的长辈，学校允许送餐。'],
  fatherCare: ['邻居和护工已经帮过忙，父亲仍更依赖家人照料。', '需要固定工资撑住开销，康复往返和上下楼由家人负责。'],
  daily: ['高铁班次能配合，再接地铁到公司。', '两个人可以买车，但公司位置不同，需要中途接驳。']
};
export const comparisonNotes: Partial<Record<string, string>> = {
  twoHomes: '同一家人先后用了两种住法。',
  weather: '大雪和暴雨是两次返程。能否提前返程，取决于那次停运是在出门前还是途中。',
};
export const followupContexts: Partial<Record<string, string>> = {
  retakeClasses: '八门课得和大三的必修课一起排。有时同一时段，三栋楼里各有一门要上的课。',
  ceremony: '你们原本打算领证后就算办完了。父母多次提起婚礼，两个人开始商量能省掉哪些流程。',
  runway: '接到写段子的机会后，你离开了有固定收入的前台岗位。接下来房租和吃饭的钱还得有着落。',
  pickup: '买车之后，你们只有一辆车。两家公司离高速的距离不一样，下班时间也经常不同。',
  work: '跨城开车以后，回家的时间还得看什么时候下班。原岗位常加班，你开始找能准时走的工作。'
};
export const passageLocations: Partial<Record<string, string>> = {
  foodEditorToBeijing: '看「拍拍」本人自述的三个小节，从家乡美食号到北京，以及回到报社做推广',
  workInJinshanAgain: '看南方周末采访全文后半，汪家昊在市区工作、面试金山公司与结婚后通勤',
  retakeQuizWeight: '看中科大评课社区「abcysp」的 2020 秋重修班留言，缺一次小测、找老师和期末出分',
  nurseryRefundMediation: '看人民法院报「教培退款」一节，小美联系同班家长、线上调解和机构当天付款',
  ruoqiHalfDayCare: '看三联生活周刊读者微辰的记录末尾，若琦解封后换钟点工、辞职和三个月后送半托',
  campusHiringAfterRetakes: '看哈理工易宽自述开头，从挂科、重修到秋招先投硬件及后来签约产品岗',
  accompanyAtNursery: '看中国福利会托儿所张懿记录的情景片段一、二及家园协作段',
  familyCareBriefing: '看世界新闻网上的当事人自述，从实地考察、参加院方会议和发小册子到向营养师反馈',
  pairedDeveloper: '看自述「Current job and reflections」与「Creating your own mentorship」，从定期结对到带教离职后找同事',
  dongjingDriver: '看新闻晨报顾筝原报第 7 版开头，洞泾同事发消息、等车和后来自己开车的段落',
  hometownFoodEditor: '看半岛新闻谷朝明对话「裸辞，我想去流浪」中第一次裸辞、在惠州做小编、后来做内容策划的段落',
  auditOfferAgain: '看 r/Accounting 讨论中 DirkNowitzkisWife 的本人留言，接受留任条件、升到主管和重新接受经理岗',
  roomForChildcare: '看三联生活周刊驳静采访第 3 节末尾，年初换房、丽君的通勤和亮亮晚归接送',
  sijingMetro: '看新闻晨报顾筝原报第 7 版，前段的 9 号线停运绕行和后半段平日通勤',
  opticsRetake: '看科大评课社区「曹子凉」的 2021 春留言，从大三重修选课到期中、期末及最终给分',
  nurseryAfterWork: '看北青深一度王涓婷采访中小敏第二天到园，以及「家长的分离焦虑」中与老师沟通的段落',
  nurseryMonitor: '看新京报记者叶红梅采访中高女士预付费、查看监控、讲述签协议经过的段落及受访者所供的协议照片',
  closerCareHome: '看朱玲自述「三」「四」中与弟弟考察三处院点、搬回北京和头一周探望的记录',
  commuteMoveTogether: '看少数派狗空蓝自述「通勤三」至「通勤五」，包括同住后再搬家和脚疼时改坐公交',
  jobOfferStay: '看牛客原帖「第一次尝试跳槽」「事与愿违」「离职导火索」与「第二份工作」里的重新投递、赴沪和上手经历，以及「后续」和另帖的裁撤后求职',
  duChildcare: '看三湘都市报记者李琪采访「现状」开头杜红辞退邻居、请母亲与孩子回湖北的段落',
  niniChildcare: '看燃财经采访「27岁重回职场」中妮妮讲辞职、在家带娃做兼职和重找工作的段落',
  replayRetake: '看评课社区「比卡比卡」标为 2022 春的评论，含 7 月 11 日成绩更新',
  freelanceGap: '看三联生活周刊祁十一采访第 2 节李耳不续约、接写稿和扩大求职范围的段落',
  commuteSongjiang: '看南方周末采访的金山通勤段和全文后半金萱辞职、搬到松江、夫妻共同通勤、随后换到静安寺附近及在松江买房',
  careVisitTeam: '看人民日报第 12 版「重病患者」中赵红申请、用定点服务及当天上门的描写',
  careKeepRotation: '看偶尔治愈采访「到父母家上班」和「无处可去」中李健轮班、考察与尝试找护工',
  campusSolo: '看报到前和家人商量、到站与室友会合的段落',
  campusSibling: '看哥哥送自己去青岛报到、到校向学长问路的段落',
  careReturn: '看第 2 至 3 节，从辞职带娃到返岗和托班',
  careRural: '看「水土不服」及「送回老家以后」',
  careInLaws: '看从分家协商到回归的段落',
  schoolDetour: '看「退学重启」及「突破瓶颈」',
  manage: '看与父亲谈退学、返校以及办理退学手续的段落',
  transfer: '看换到英语系、补修原本没有上的课程的段落',
  repeatStudent: '看中国青年网对八门重修与清晨自习的采访，以及华西都市报采访「幡然醒悟」的撞课处理',
  retakeWithRoommates: '看文汇报储舒婷整理的闻明帅口述，从大一挂科、大三补完到考研转求职的段落',
  cityChildcare: '看北京晚报宗媛媛采访「入托难」中徐婷改用育儿嫂及三家日托的段落',
  physicsRetake: '看《人物》吴呈杰等采访中大一物理没过至次年重修的段落，可同时读本人回应',
  jobFirstQuit: '看时代周报王莹岭采访陈乐段，2021 年从杭州离职、在上海找到工作及前两次集中面试的回忆',
  jobKeepSalary: '看自述的跳槽原因、跳槽过程与录用选择三节',
  commuteMoveNear: '看界面新闻张圆口述，从昌平搬到海淀到后来换工作和换住处',
  commuteStayEast: '看界面新闻小周口述，从东五环合租接驳到换工作后保持原住处',
  rehab: '看广州日报肖欢欢采访「百分儿子陪父亲做康复」中保留工作与后来调整训练的段落',
  sharedCareHome: '看成都发布「居家照护」中轮照、评估和分摊护工费，以及成都全搜索新闻网「四兄妹」的每月上门回访',
  sharedCareCenter: '看重庆日报「家属不堪重负」与「有尊严的养老」、2023 年 10 月报纸原版探望段及 2024 年 1 月的分摊和探望说明',
  retakeTalk: '看逐门重修、最后一次 Java 重修机试后找老师的段落',
  quitTeacher: '看辞掉幼儿园工作与再次换工作前留储备的段落',
  quitJobSearch: '看投简历两个月、接工作，以及下次在职求职的段落',
  moveNearJob: '看谈薪、试用期通勤与搬家后的段落',
  moveFarForRent: '看市区整租、搬到房山及通勤变化的段落'
};
export const searchAliases = [
  ['辞职', '离职', '辞掉'], ['失业', '裁员', '被裁'], ['跳槽', '换岗', '换工作'],
  ['转专业', '换专业', '转系'], ['选专业', '填志愿', '报志愿'], ['出国', '留学', '海外'], ['换导师', '换组'],
  ['结婚', '领证', '婚礼', '登记'], ['丁克', '不生育', '不生'], ['生娃', '生育', '怀孕'],
  ['带娃', '带孩子', '接送'], ['照顾', '照护', '照料', '陪护'], ['独游', '独立游戏'],
  ['下架', '停止发行'], ['老人', '长者', '老年'], ['过年', '除夕', '春节']
];
