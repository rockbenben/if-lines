import { entryGroups, experiencePacks, scenes, searchAliases } from './data.ts';
import { actionLabel, afterEndScene, choiceDetail, choicePerson, eligiblePicks, nextScene } from './routes.ts';
import type { Step } from './types.ts';

export const entries = entryGroups.flatMap(([stage, ids]) => ids.map(id => ({ id, stage })));
export const entryById = new Map(entries.map(entry => [entry.id, entry]));
export const packIds = Object.keys(experiencePacks);
export const openingCandidates = packIds.flatMap(pack => experiencePacks[pack].tracks.map(([id]) => ({
  id, pack, stage: entryById.get(id)!.stage,
})));
const featuredOpeningIds = new Set([
  'firstCampusTrip', 'quitForChild', 'highSchoolAfterExam', 'borrowPC',
  'firstLayoff', 'leaveOrSearch', 'publish', 'rentRoom', 'commuteKeepOrMove',
  'fatherCare', 'careHomeRoom', 'reconnect', 'takeKitten',
]);
export const featuredOpeningCandidates = openingCandidates.filter(({ id }) => featuredOpeningIds.has(id));
export const packStages = new Map(packIds.map(id => [
  id, [...new Set(experiencePacks[id].tracks.map(([start]) => entryById.get(start)!.stage))],
]));

const routesByStart = new Map<string, Set<string>>();

function reachableRoute(start: string, firstPick?: number) {
  const cacheKey = firstPick === undefined ? start : start + ':' + firstPick;
  const cached = routesByStart.get(cacheKey);
  if (cached) return cached;
  const found = new Set<string>();
  const states = new Set<string>();
  function visit(sceneId: string, who: string | null = null, previous: string | null = null) {
    const key = [sceneId, who, previous].join(':');
    if (states.has(key)) return;
    states.add(key);
    found.add(sceneId);
    const picks = sceneId === start && who === null && firstPick !== undefined
      ? [firstPick] : eligiblePicks(sceneId, who, previous);
    for (const pick of picks) {
      const person = choicePerson(scenes[sceneId], pick);
      const next = nextScene(sceneId, pick);
      if (next) visit(next, person, sceneId);
      const later = afterEndScene(sceneId, pick);
      if (later) visit(later);
    }
  }
  visit(start);
  routesByStart.set(cacheKey, found);
  return found;
}

function isUnplayedRoute(id: string, played: ReadonlySet<string>) {
  for (const scene of reachableRoute(id)) if (played.has(scene)) return false;
  return true;
}

const packageScenes = new Map(packIds.map(id => [
  id, new Set(experiencePacks[id].tracks.flatMap(([start]) => [...reachableRoute(start)])),
]));

export function packsForScene(sceneId: string) {
  return packIds.filter(id => packageScenes.get(id)?.has(sceneId));
}

export function packIdsForExperience(pack: string | null, start: string) {
  return pack ? [pack] : packsForScene(start);
}

export function nextExperience(
  ending: Pick<Step, 'id' | 'pick'>, currentPacks: string[], played: Set<string>,
) {
  const later = afterEndScene(ending.id, ending.pick);
  if (later && isUnplayedRoute(later, played)) return { id: later, packId: currentPacks[0] ?? null };
  return null;
}

export function relatedExperience(
  ending: Pick<Step, 'id' | 'pick'>, currentPacks: string[], played: Set<string>,
) {
  const chapter = relatedScene(ending);
  if (chapter && isUnplayedRoute(chapter, played)) {
    const chapterPacks = packsForScene(chapter);
    return { id: chapter, packId: currentPacks.find(id => chapterPacks.includes(id)) ?? chapterPacks[0] ?? null };
  }

  // Directory entries are separate openings, even when their pack or stage matches.
  return null;
}

export function relatedScene({ id, pick }: Pick<Step, 'id' | 'pick'>) {
  return scenes[id].nextChapter?.[pick] ?? relatedAfter[id]?.[pick];
}

const relatedAfter: Partial<Record<string, Partial<Record<number, string>>>> = {
  home: { 1: 'visits' },
  tryDailyFromZhangjiakou: { 0: 'visits' },
};

const authoredOpenings: Partial<Record<string, [label: string, detail: string]>> = {
  prepareForGraduateExamOnOneTry: ['毕业前，准备考研', '家里供不起再考一年，一名大三学生决定准备这一次考试。'],
  graduateWork: ['毕业后，找第一份工作', '第一份简历就要寄出去了。你会带上所学专业，还是上课之外做出的作品？'],
  changeAdvisor: ['读研后，遇到换导师的难题', '你想换组，新导师还没着落。你准备找学院沟通，还是再和原导师谈谈？'],
  sendGraduateAwardHome: ['读研时，安排一笔奖金', '有人把奖金寄回家交学费，有人用奖学金给研究原型补经费。'],
  learnNewJobFromRecords: ['入职后，熟悉新团队的工作', '有人翻团队留下的记录，也有人跟带教结对，从小功能做起。'],
  gradExam: ['先工作，再考虑考研', '有人用下班时间准备，也有人辞职后集中复习。'],
  coverPhd: ['博士延期后，怎么补生活费', '助学补助停了，孩子又要住院。你听兼职骑手聊过怎么跑单。'],
  campusParcelOfficeClosed: ['报到第一晚，被褥还没拿到', '已经到学校了，寄来的被褥还在快递站，今晚得想办法把床铺上。'],
  campusFirstMeal: ['报到第二天，和新同学一起吃饭？', '哥哥走了。昨晚一起打扑克的同学，也都是一个人来上学的。'],
  collegeTime: ['开学后，没课的时间怎么过？', '学校在招社团新人，宿舍里也能打游戏。晚上和周末都由你自己安排。'],
  uniform: ['天冷了，去哪里换一套合身的校服？', '原来的冬季校服穿小了。学校有循环驿站，同校家长也在群里转手。'],
};

const afterArrival = ['campusParcelOfficeClosed', 'campusFirstMeal', 'collegeTime'];
const afterAdmission = ['changeAdvisor', 'sendGraduateAwardHome', 'graduateWork'];
const afterFirstOffer = ['learnNewJobFromRecords', 'gradExam'];
const afterRouteDisruption = ['weather', 'rail'];
const nextOpenings: Partial<Record<string, string[]>> = {
  earlyExam: ['planHighSchoolReentry'],
  recordChildsCodingLesson: ['submitCodingCampGame'],
  submitCodingCampGame: ['tryContest', 'learnGame'],
  schoolMeal: ['mealAtSchool'],
  mealAtSchool: ['pickupSchool'],
  studyForNovel: ['examReturn'],
  'retrieveNovel:1': ['studyForNovel'],
  'schoolTrack:0': ['major'],
  'migrantSchool:1': ['examReturn', 'nearHighSchool'],
  'migrantSchool:2': ['nearHighSchool'],
  reviewBiology: ['examReturn'],
  'leaveCollege:1': afterAdmission,
  'jobAfterRetakeExam:1': afterAdmission,
  'clubRole:0': ['graduateWork', 'prepareForGraduateExamOnOneTry', 'retakeClasses'],
  'clubRole:1': ['prepareForGraduateExamOnOneTry'],
  askForPhysicsPaper: ['prepareRetakes'],
  sitLinearAlgebraExams: ['chooseStudyAfterRetakes', 'takeOpticsRetakeExams'],
  recordOpticsRetakeExperience: ['chooseStudyAfterRetakes'],
  sitCalculusFinalAfterMissedQuiz: ['chooseStudyAfterRetakes'],
  'afterPhD:0': ['startWorkAfterOffer', 'graduateWork'],
  'afterPhD:1': ['applyForDoctorateAfterPractice'],
  changeAdvisor: ['afterPhD', 'coverPhd'],
  'gradExam:0': ['commuteStudy', 'reapplyAfterWorking'],
  'gradExam:1': ['raiseGraduateExamTarget', 'prepareForGraduateExamOnOneTry'],
  'abroadWork:1': ['startWorkAfterOffer'],
  campusRideFromStation: ['campusCheckInWithVolunteers', ...afterArrival],
  campusParcelOfficeClosed: ['campusFirstMeal', 'collegeTime'],
  'campusCheckInWithVolunteers:0': afterArrival,
  'undercut:0': ['uniform'],
  'chooseLiberalArtsCollege:0': ['prepareForGraduateExamOnOneTry', 'graduateWork'],
  'attendInstituteInterviews:0': afterAdmission,
  'extendStudy:0': afterAdmission,
  'reapplyAfterWorking:0': afterAdmission,
  'navigateCampusAfterDoctoralAdmission:0': ['acceptDoctoralRoommate'],
  'filmScreenReaderWithRoommate:0': ['navigateCampusAfterDoctoralAdmission'],
  'seekMoreInterpretingSupport:0': ['readHandout', 'accessibleGradExam'],
  'setDeliveryShiftLimit:0': ['canteenJob', 'applyLoan'],
  'graduateWork:0': afterFirstOffer,
  'planMakeupStudyAfterSigning:0': ['tryModel', 'gradExam'],
  'planMakeupStudyAfterSigning:1': afterFirstOffer,
  'signProductRoleAfterInterview:0': afterFirstOffer,
  'weighOffersAfterRetakeExam:0': afterFirstOffer,
  'firstLayoff:1': ['learnNewJobFromRecords', 'startWorkAfterOffer'],
  'interviewWeekForShanghai:0': ['startWorkAfterOffer', 'learnNewJobFromRecords'],
  'takeRenewedAuditOffer:0': ['startWorkAfterOffer', 'learnNewJobFromRecords'],
  'askPeersAfterMentorLeaves:0': ['startWorkAfterOffer'],
  searchAfterShanghaiLayoff: ['startWorkAfterOffer'],
  widenFreelanceJobSearch: ['startWorkAfterOffer'],
  'afterHometown:1': ['startWorkAfterOffer'],
  'hometownIncome:0': ['afterHometown', 'hometownBus'],
  learnToCookAtHome: ['commuteKeepOrMove'],
  writeAfterYogaTrial: ['widenFreelanceJobSearch', 'growIntoFoodPlanning'],
  maintainGameAfterSale: ['launchUpdate', 'patchAfterEastshadeLaunch'],
  'publishNextGameAlone:1': ['signPublisher', 'launchGame'],
  'publishNextGameAlone:2': ['launchUpdate', 'maintainGameAfterSale'],
  patchAfterEastshadeLaunch: ['maintainGameAfterSale', 'launchUpdate'],
  launchUpdate: ['maintainGameAfterSale', 'publishNextGameAlone'],
  startBrand: ['hireAfterRestartingBusiness'],
  'runway:1': ['siblingsNeedHelp', 'elderDay'],
  'restartBusiness:1': ['startBrand'],
  'acceptQuickOffer:1': ['startWorkAfterOffer'],
  'acceptQuickOffer:2': ['widenFreelanceJobSearch'],
  'acceptQuickOffer:3': ['interviewWeekForShanghai'],
  'hometownIncome:1': ['writeAfterYogaTrial'],
  'takeMediaRoleInHuizhou:0': ['writeAfterYogaTrial'],
  'writePromotionForLocalRestaurant:0': ['writeAfterYogaTrial', 'hometownIncome'],
  'hireAfterRestartingBusiness:0': ['startBrand', 'signPublisher'],
  'leaveAfterWedding:0': ['dividePayForDebt', 'salesAfterDebt'],
  'describeSignedDaycareTerms:0': ['courseRefund'],
  'settleNurseryRefundThroughMediation:0': ['courseRefund'],
  'askTeacherAfterNurseryPickup:0': ['takeChildHomeForNurseryNap'],
  'takeChildHomeForNurseryNap:0': ['sendChildToHalfDayCare'],
  'acceptAgencyJobAfterChildcare:0': ['hireAfterReturn'],
  'returnSharedCare:0': ['splitDaycareDropoffAndPickup'],
  'shareHomeAfterHospital:0': ['rentForThree'],
  hideQuit: ['dontTellGrandma'],
  'parenthood:0': ['careHomeRoom'],
  unexpectedBaby: ['pregnantCommute'],
  returnFromLeave: ['hireAfterReturn', 'flexShift'],
  splitDaycareDropoffAndPickup: ['tryOfficeNursery'],
  sendChildToHalfDayCare: ['interviewAfterChildcare', 'studyBetweenChildcare'],
  tryOfficeNursery: ['splitDaycareDropoffAndPickup'],
  grandparentChangesCity: ['sendBackAfterRent'],
  'sendBackAfterRent:0': ['grandparentChangesCity'],
  'sendBackAfterRent:1': ['tryOfficeNursery', 'splitDaycareDropoffAndPickup'],
  meetSpareRoomTenant: ['twoHomes'],
  buyInSongjiangAndReturnOnWeekends: ['distance', 'weekly'],
  weather: ['rerouteAfterSijingClosure', 'rail'],
  workFromHomeAfterTyphoon: ['rerouteAfterSijingClosure', 'weather'],
  'pickup:2': ['busAfterFootPain'],
  keepNearbyCareVisits: ['visitAfterCloserCareMove'],
  visitFatherAfterCareIncident: ['keepNearbyCareVisits'],
  raiseMealConcernAtCareCenter: ['keepNearbyCareVisits'],
  askForHomeCareWorker: ['hireSharedCareAide'],
  'careHomeRoom:0': ['latePartner'],
  teachFlute: ['retireTeach', 'teachAfterStudyingInFudan'],
  'cubeRace:1': ['retireTeach', 'teachAfterStudyingInFudan'],
  'boardLineTwoAtXujing:0': afterRouteDisruption,
  'driveAfterDongjingWait:0': afterRouteDisruption,
};

const openingsAfterComparison: Partial<Record<string, string[]>> = {
  sendGraduateAwardHome: ['changeAdvisor', 'coverPhd', 'graduateWork'],
};

export function hasOpeningsAfterComparison(id: string) {
  return Object.hasOwn(openingsAfterComparison, id);
}

const themesByStandaloneScene: Partial<Record<string, string[]>> = {
  waitAtSchoolGate: ['pickup'],
  renewAfterschoolCare: ['pickup'],
  acceptAgencyJobAfterChildcare: ['pickup'],
  closeSpendingAccounts: ['debt'],
  leaveDiscountedBagInFavorites: ['debt'],
};

const independentOpeningsByPack: Partial<Record<string, string[]>> = {
  outing: ['rerouteAfterSijingClosure', 'weather', 'rail'],
  courseRefund: ['respondToDaycareRefundTerms', 'settleNurseryRefundThroughMediation', 'describeSignedDaycareTerms'],
  pet: ['catSurgery', 'writeAfterYogaTrial'],
  holiday: ['visits', 'weekly', 'distance'],
};

const furtherOpeningsByPack: Partial<Record<string, string[]>> = {
  reconnect: ['visits'],
  elder: ['visitAfterCloserCareMove', 'elderDay', 'splitHouseholdCosts'],
  retirement: ['careHomeRoom'],
  access: ['changeAdvisor', 'prepareForGraduateExamOnOneTry'],
  games: ['runway', 'budgetAfterFirstQuit'],
};

function nearbyExperiencePacks(endingId: string, currentPacks: string[]) {
  const themes = [...new Set([...packsForScene(endingId), ...currentPacks, ...(themesByStandaloneScene[endingId] ?? [])])];
  return [...new Set([...themes, ...themes.flatMap(id => experiencePacks[id].related ?? [])])];
}

const choiceOpenings: Partial<Record<string, [id: string, picks: number[]]>> = {
  mountain: ['mountain', [0, 1, 2]],
  mountainBusAfterWalking: ['mountain', [0, 1]],
  takeKitten: ['takeKitten', [0, 1]],
  catSurgery: ['takeKitten', [1]],
  postAboutCatsRecovery: ['takeKitten', [1]],
  firstHoliday: ['firstHoliday', [0, 1, 2, 3]],
  holiday: ['holiday', [0, 1, 2, 3]],
  courseRefund: ['courseRefund', [0, 1]],
};

interface SuggestedExperience {
  id: string;
  label: string;
  detail: string;
  packId: string | null;
  pick?: number;
  revisit?: true;
}

function canOpenAnotherExperience(id: string, who: string, played: Set<string>) {
  const scene = scenes[id];
  return scene.choices.every((_, pick) => choicePerson(scene, pick) !== who) && isUnplayedRoute(id, played);
}

export function nextIndependentOpening(
  ending: Pick<Step, 'id' | 'who'>, played: Set<string>, visited: ReadonlySet<string>, currentPacks: string[] = [],
) {
  const stage = entryById.get(ending.id)?.stage;
  const canOpen = ({ id }: { id: string }) => canOpenAnotherExperience(id, ending.who, played);
  const nearbyPacks = nearbyExperiencePacks(ending.id, currentPacks);
  const authored = nearbyPacks.flatMap(pack => independentOpeningsByPack[pack] ?? [])
    .map(id => ({ id, pack: packsForScene(id)[0] ?? null })).filter(canOpen);
  const available = openingCandidates.filter(canOpen);
  const nearby = nearbyPacks.flatMap(pack => available.filter(candidate => candidate.pack === pack));
  const entirelyUnread = ({ id }: { id: string }) => isUnplayedRoute(id, visited);
  const next = authored.find(entirelyUnread)
    ?? authored.find(candidate => !visited.has(candidate.id))
    ?? nearby.find(entirelyUnread)
    ?? nearby.find(candidate => !visited.has(candidate.id))
    ?? authored[0]
    ?? nearby[0]
    ?? available.find(candidate => candidate.stage === stage && !visited.has(candidate.id))
    ?? available.find(candidate => !visited.has(candidate.id))
    ?? available.find(candidate => candidate.stage === stage)
    ?? available[0];
  if (!next) return null;
  const scene = scenes[next.id];
  return { id: next.id, label: scene.play?.title ?? scene.title, packId: next.pack };
}

export function suggestedExperiences(
  ending: Pick<Step, 'id' | 'pick' | 'who'>, currentPacks: string[], played: Set<string>, visitedScenes: ReadonlySet<string>,
  playedChoices: ReadonlySet<string> = new Set(),
): SuggestedExperience[] {
  const canOpen = (id: string) => {
    const scene = scenes[id];
    return scene.who !== ending.who && canOpenAnotherExperience(id, ending.who, played);
  };
  const afterComparison = openingsAfterComparison[ending.id];
  const preferred = afterComparison ?? nextOpenings[ending.id + ':' + ending.pick] ?? nextOpenings[ending.id] ?? [];
  const authored = preferred.filter(canOpen).map(id => {
    const scene = scenes[id];
    const [label, detail] = authoredOpenings[id] ?? [scene.play?.title ?? scene.title,
      (scene.chapterOpening ?? scene.text).split('\n')[0]];
    return { id, label, detail, packId: packsForScene(id)[0] ?? null };
  });
  function unreadFirst<T extends { id: string }>(options: T[]) {
    return options.filter(({ id }) => !visitedScenes.has(id)).sort((a, b) =>
      Number(isUnplayedRoute(b.id, visitedScenes)) - Number(isUnplayedRoute(a.id, visitedScenes)));
  }
  const unopened = unreadFirst(authored);
  if (unopened.length) return unopened;
  if (afterComparison) return revisit(authored);

  const options = new Map<string, SuggestedExperience>();
  const nearbyPacks = nearbyExperiencePacks(ending.id, currentPacks);
  for (const packId of nearbyPacks) {
    for (const [id, label, detail] of experiencePacks[packId].tracks) {
      if (options.has(id) || !canOpen(id)) continue;
      options.set(id, { id, label, detail, packId });
    }
  }
  const nearby = unreadFirst([...options.values()]).slice(0, 3);
  if (nearby.length) return nearby;

  const direct = choiceOpenings[ending.id];
  let triedBranches: SuggestedExperience[] = [];
  if (direct) {
    const [id, picks] = direct;
    const branches = picks.filter(pick => choicePerson(scenes[id], pick) !== ending.who
      && [...reachableRoute(id, pick)].every(sceneId => sceneId === id || !played.has(sceneId)))
      .map(pick => ({
        id, pick, label: actionLabel(id, pick), detail: choiceDetail(id, pick), packId: packsForScene(id)[0] ?? null,
      }));
    const untried = branches.filter(({ pick }) => !playedChoices.has(id + ':' + pick));
    if (untried.length) return untried;
    triedBranches = branches;
  }
  // A pack can contain independent scenes beyond the openings shown in its directory card.
  for (const packId of nearbyPacks) {
    const packScenes = packageScenes.get(packId)!;
    const candidates = [...packScenes, ...(furtherOpeningsByPack[packId] ?? [])];
    const fresh = candidates.find(id => canOpen(id) && isUnplayedRoute(id, visitedScenes));
    if (fresh) {
      const scene = scenes[fresh];
      return [{
        id: fresh, label: scene.play?.title ?? scene.title, detail: (scene.chapterOpening ?? scene.text).split('\n')[0],
        packId: packScenes.has(fresh) ? packId : packsForScene(fresh)[0] ?? null,
      }];
    }
  }
  if (triedBranches.length) return revisit(triedBranches);
  return revisit(authored.length ? authored : [...options.values()]);
}

function revisit(options: SuggestedExperience[]): SuggestedExperience[] {
  return options.slice(0, 3).map(option => ({ ...option, revisit: true }));
}

function normalizeSearch(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

const searchIndex = entries.map(entry => {
  const scene = scenes[entry.id];
  const titles = [scene.title, scene.play?.title ?? '', scene.guidedTitle ?? ''].map(normalizeSearch).filter(Boolean);
  const actions = scene.choices.flatMap(([label], pick) => {
    const display = scene.actionLabels?.[pick];
    return display ? [normalizeSearch(label), normalizeSearch(display)] : [normalizeSearch(label)];
  });
  const context = [scene.text, scene.chapterOpening ?? '', entry.stage].map(normalizeSearch);
  const conditions = scene.choices.flatMap((_, pick) => {
    const text = choiceDetail(entry.id, pick);
    return text ? [{ text, normalized: normalizeSearch(text) }] : [];
  });
  return { ...entry, titles, actions, context, conditions };
});

export function exactEntries(query: string) {
  const title = normalizeSearch(query);
  return searchIndex.filter(entry => entry.titles.includes(title));
}

export function findEntries(query: string) {
  const words = query.normalize('NFKC').toLowerCase()
    .replace(/^(小学|初中|高中|大学|退休)(?=\p{L}{2,})/u, '$1 ')
    .match(/[\p{L}\p{N}]+/gu) ?? [];
  if (!words.length) return [];
  const exactTitle = normalizeSearch(query);
  const terms = words.map(word => ({ word, variants: searchAliases.find(group => group.includes(word)) ?? [] }));
  return searchIndex.flatMap(({ id, stage, titles, actions, context, conditions }) => {
    if (titles.includes(exactTitle)) return [{ id, stage, score: words.length * 8 + 1, condition: undefined }];
    let score = 0;
    let condition: string | undefined;
    for (const { word, variants } of terms) {
      if (titles.some(title => title.includes(word))) score += 8;
      else if (actions.some(label => label.includes(word))) score += 5;
      else if (variants.some(item => titles.some(title => title.includes(item)))) score += 4;
      else {
        const directCondition = conditions.find(({ normalized }) => normalized.includes(word));
        const aliasCondition = conditions.find(({ normalized }) => variants.some(item => normalized.includes(item)));
        if (directCondition || context.some(text => text.includes(word))) {
          score += 3;
          condition ??= directCondition?.text;
        } else if (aliasCondition || variants.some(item => [...actions, ...context].some(text => text.includes(item)))) {
          score += 1;
          condition ??= aliasCondition?.text;
        } else return [];
      }
    }
    return [{ id, stage, score, condition }];
  }).sort((a, b) => b.score - a.score).map(({ id, stage, condition }) => ({ id, stage, condition }));
}

const packSearchIndex = packIds.map(id => {
  const { title, tracks } = experiencePacks[id];
  const openings = tracks.map(([sceneId, label, detail]) => ({
    sceneId, label: normalizeSearch(label), detail: normalizeSearch(detail),
  }));
  return { id, title: normalizeSearch(title), openings };
});

export function exactPacks(query: string) {
  const title = normalizeSearch(query);
  return packSearchIndex.filter(pack => pack.title === title).map(pack => pack.id);
}

export function findPacks(query: string, matches: ReturnType<typeof findEntries>) {
  const term = normalizeSearch(query);
  const packs = new Map<string, string | undefined>();
  if (!term) return packs;
  for (const { id, title, openings } of packSearchIndex) {
    const contained = packageScenes.get(id)!;
    const sceneId = matches.find(entry => contained.has(entry.id))?.id
      ?? openings.find(track => track.label.includes(term) || track.detail.includes(term))?.sceneId;
    if (sceneId || title.includes(term)) packs.set(id, sceneId);
  }
  return packs;
}
