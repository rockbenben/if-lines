import assert from 'node:assert/strict';
import { experiencePacks, people, scenes } from '../src/data.ts';
import { entries, nextExperience, packIdsForExperience } from '../src/directory.ts';
import { afterEndScene, choicePerson, locate, nextScene, restorePath, storyRoute } from '../src/routes.ts';
import { restore } from '../src/storage.ts';

const directory = new Set(entries.map(({ id }) => id));
assert.equal(directory.size, entries.length);
assert.deepEqual([...directory].sort(), Object.keys(scenes).sort());
for (const [id, scene] of Object.entries(scenes)) {
  assert.ok(Object.hasOwn(people, scene.who), id);
  assert.equal(typeof scene.title, 'string', id);
  assert.equal(typeof scene.text, 'string', id);
  if (scene.ending !== undefined) assert.equal(typeof scene.ending, 'string', id);
  assert.ok(Array.isArray(scene.choices) && scene.choices.length > 0, id);
  for (const [pick, [label, target, result]] of scene.choices.entries()) {
    assert.equal(typeof label, 'string', id);
    assert.equal(typeof result, 'string', id);
    assert.ok(target === null || Object.hasOwn(scenes, target), id);
    assert.equal(nextScene(id, pick), target, id);
    assert.ok(Object.hasOwn(people, choicePerson(scene, pick)), id);
  }
  for (const previous of scene.compareAfter ?? []) {
    assert.ok(directory.has(previous), id);
  }
  for (const [pick, target] of Object.entries(scene.afterEnd ?? {})) {
    assert.equal(afterEndScene(id, Number(pick)), target, id);
  }
  for (const [pick, target] of Object.entries(scene.nextChapter ?? {})) {
    assert.equal(scene.choices[Number(pick)][1], null, id);
    assert.ok(directory.has(target) && scenes[target].chapterOpening, id);
    assert.notEqual(scenes[target].who, choicePerson(scene, Number(pick)), id);
  }
  for (const [pick, passage] of Object.entries(scene.passages ?? {})) {
    assert.ok(Object.hasOwn(scene.choices, pick), id);
    assert.equal(typeof passage, 'string', id);
  }
}

const packs = Object.values(experiencePacks);
const starts = packs.flatMap(pack => pack.tracks.map(([id]) => id));
for (const { related = [] } of packs) {
  for (const id of related) assert.ok(Object.hasOwn(experiencePacks, id), id);
}
const packScenes = new Set();
let prefixes = 0;
let endings = 0;

function walk(route, reached) {
  const { id, steps, picks } = locate(route);
  if (reached && id) reached.add(id);
  if (!reached) {
    prefixes++;
    const restored = restorePath(route, steps.map(step => step.label));
    assert.deepEqual(restored, route);
  }
  if (!id) {
    if (!reached) {
      endings++;
      const played = new Set(steps.map(step => step.id));
      const next = nextExperience(steps.at(-1), packIdsForExperience(null, route[0].jump), new Set(), played);
      assert.ok(next && !played.has(next.id), route[0].jump);
    }
    return;
  }
  assert.ok(picks.length > 0, id);
  for (const pick of picks) {
    assert.ok(!steps.some(step => step.id === nextScene(id, pick)), id);
    walk([...route, { pick }], reached);
  }
}

for (const id of starts) {
  assert.ok(directory.has(id), id);
  walk([{ jump: id }], packScenes);
}
for (const id of directory) walk([{ jump: id }]);

const baseline = { packs: packs.length, starts: starts.length, packScenes: packScenes.size,
  directory: directory.size, endings, prefixes };
assert.deepEqual(baseline, { packs: 33, starts: 92, packScenes: 236,
  directory: 277, endings: 518, prefixes: 1153 });

for (const [id, person] of [
  ['takeKitten', 'kittenFoster'],
  ['pregnantCommute', 'keepBusDuringPregnancy'],
  ['careHomeRoom', 'homeCareTeacher'],
  ['jobAfterRetakeExam', 'repeatShuExam'],
  ['leaveCollege', 'majorGraduateSwitch'],
  ['firstLayoff', 'transferAfterTeamClosure'],
  ['payInternRent', 'internHotelSwitch'],
  ['campusParcelOfficeClosed', 'campusParcelWithHelp'],
  ['flexShift', 'returnWithLateCare'],
  ['sendGraduateAwardHome', 'fundPrototypeTests'],
  ['borrowPC', 'schoolCodingLab'],
  ['readHandout', 'requestSlidesBeforeClass'],
  ['sendBackAfterRent', 'hospitalDaycareAfterFamily'],
  ['delayCommuteMove', 'moveBeforeStarting'],
  ['nearHighSchool', 'boardingHighSchool'],
  ['communityWard', 'palliativeAtHome'],
  ['cubeRace', 'helpTeachCube'],
  ['unexpectedBaby', 'sendPregnancyTestPhoto'],
  ['mealAtSchool', 'packLunchWithSchoolFruit'],
  ['quitForCare', 'workAndRotateElderCare'],
  ['reconnectAfterReply', 'stopContactAfterMessages'],
  ['clubRole', 'leaveClubToPrepare'],
  ['planMakeupStudyAfterSigning', 'startWorkBeforeGraduateStudy'],
  ['restartBusiness', 'stayEmployedAfterDebt'],
]) {
  const opening = [{ jump: id }];
  assert.deepEqual(locate(opening).picks, [0, 1], id);
  const alternate = locate([...opening, { pick: 1 }]);
  assert.equal(alternate.steps[0].who, person, id);
  assert.equal(alternate.id, null, id);
  assert.equal(afterEndScene(id, 1), null, id);
  assert.equal(scenes[id].nextChapter?.[1], undefined, id);
  assert.ok(scenes[id].passages?.[1], id);
}
const newGame = [{ jump: 'publishNextGameAlone' }];
assert.deepEqual(locate(newGame).picks, [0, 1, 2]);
for (const [pick, person] of [[1, 'pitchNextGame'], [2, 'partnerForSandrock']]) {
  const alternate = locate([...newGame, { pick }]);
  assert.equal(alternate.steps[0].who, person);
  assert.equal(alternate.id, null);
  assert.equal(afterEndScene('publishNextGameAlone', pick), null);
  assert.ok(scenes.publishNextGameAlone.passages?.[pick]);
}
for (const [previous, id, continuation] of [
  ['rentForThree', 'sendBackAfterRent', null],
  ['negotiateCommute', 'delayCommuteMove', 'moveCloserToWork'],
  ['artRide', 'nearHighSchool', 'earlyExam'],
  ['hireAide', 'quitForCare', 'noonJob'],
  ['collegeTime', 'clubRole', null],
  ['moveSalesJob', 'restartBusiness', null],
]) {
  const branch = [{ jump: previous }, { pick: 0 }];
  assert.equal(locate(branch).id, id);
  assert.deepEqual(locate(branch).picks, [0, 1], id);
  assert.equal(locate([...branch, { pick: 0 }]).id, continuation, id);
  const alternate = locate([...branch, { pick: 1 }]).steps.at(-1);
  assert.notEqual(alternate.who, alternate.following, id);
}
const vacancy = [{ jump: 'searchAfterQuitting' }, { pick: 0 }];
assert.equal(locate(vacancy).id, 'acceptQuickOffer');
assert.deepEqual(locate(vacancy).picks, [0, 1, 2, 3]);
assert.equal(locate([...vacancy, { pick: 0 }]).id, 'searchWhileEmployed');
assert.equal(locate([...vacancy, { pick: 1 }]).steps.at(-1).who, 'declineLowOffer');
assert.equal(locate([...vacancy, { pick: 2 }]).steps.at(-1).who, 'declineRelocationOffer');
assert.equal(locate([...vacancy, { pick: 2 }]).id, null);
assert.ok(scenes.acceptQuickOffer.passages?.[2]);
const oneDayOffer = locate([...vacancy, { pick: 3 }]);
assert.equal(oneDayOffer.steps.at(-1).who, 'declineOneDayOffer');
assert.equal(oneDayOffer.steps.at(-1).following, locate(vacancy).steps.at(-1).who);
assert.equal(oneDayOffer.id, null);
assert.ok(scenes.acceptQuickOffer.passages?.[3]);
const cubeCourse = [{ jump: 'retireClass' }, { pick: 1 }];
assert.deepEqual(locate([{ jump: 'schoolMeal' }, { pick: 2 }]).picks, [0, 1]);
assert.equal(locate([{ jump: 'firstHoliday' }, { pick: 2 }]).steps[0].who, 'splitAfterHolidayRotation');
assert.equal(locate([{ jump: 'reconnectAfterReply' }, { pick: 0 }]).steps[0].who, 'keepContactAfterMessages');
assert.equal(locate(cubeCourse).id, 'cubeRace');
assert.deepEqual(locate(cubeCourse).picks, [0, 1]);
const mountain = [{ jump: 'mountain' }];
assert.deepEqual(locate(mountain).picks, [0, 1, 2]);
assert.equal(locate([...mountain, { pick: 2 }]).id, 'mountainBusAfterWalking');
const mountainBus = locate([...mountain, { pick: 2 }, { pick: 0 }]);
assert.equal(mountainBus.id, null);
assert.deepEqual(mountainBus.steps.map(step => step.who), ['mountainChangeRoute', 'mountainChangeRoute']);
const finances = [{ jump: 'acceptPartnerSalary' }];
assert.deepEqual(locate(finances).picks, [0, 1]);
assert.equal(locate([...finances, { pick: 0 }]).id, 'splitHouseholdCosts');
assert.equal(locate([...finances, { pick: 1 }]).steps[0].who, 'keepSeparateSalaryCard');
assert.equal(locate([...finances, { pick: 1 }]).id, null);
const workFirst = [{ jump: 'extendStudy' }, { pick: 1 }];
assert.equal(locate(workFirst).id, 'reapplyAfterWorking');
assert.deepEqual(locate([...workFirst, { pick: 0 }]).steps.map(step => step.who),
  ['reapplyAfterEmployment', 'reapplyAfterEmployment']);
const sharedCar = [{ jump: 'daily' }, { pick: 1 }];
assert.equal(locate(sharedCar).id, 'pickup');
assert.deepEqual(locate(sharedCar).picks, [0, 1, 2]);
assert.equal(locate([...sharedCar, { pick: 0 }]).steps.at(-1).who, 'hz');
assert.equal(locate([...sharedCar, { pick: 2 }]).steps.at(-1).who, 'bikeToBusForWork');
assert.equal(afterEndScene('pickup', 2), null);
assert.equal(locate([{ jump: 'borrowPC' }, { pick: 0 }]).id, 'tryContest');
assert.deepEqual(locate([{ jump: 'blindHighSchool' }, { pick: 0 }]).picks, [0, 1]);
assert.equal(afterEndScene('readHandout', 0), 'acceptDoctoralRoommate');
const fromRegistration = [{ jump: 'marriage' }, { pick: 0 }];
assert.deepEqual(locate(fromRegistration).picks, [0, 1, 2]);
assert.equal(locate([...fromRegistration, { pick: 2 }]).steps.at(-1).who, 'travelAfterRegistration');
assert.equal(afterEndScene('ceremony', 2), null);
assert.deepEqual(locate([{ jump: 'chooseStudyAfterRetakes' }, { pick: 0 }]).picks, [0, 1]);
assert.deepEqual(locate([{ jump: 'majorTalk' }, { pick: 0 }]).picks, [0, 1]);
assert.deepEqual(locate([{ jump: 'firstCampusTrip' }, { pick: 2 }]).picks, [0, 1]);
assert.deepEqual(locate([{ jump: 'collegeChange' }, { pick: 0 }]).picks, [0, 1]);
assert.equal(locate([{ jump: 'firstLayoff' }, { pick: 0 }]).id, 'secondLayoff');
assert.equal(locate([{ jump: 'payInternRent' }, { pick: 0 }]).id, 'backAfterIntern');
assert.equal(locate([{ jump: 'takeKitten' }, { pick: 0 }]).id, 'catSurgery');
assert.equal(locate([{ jump: 'pregnantCommute' }, { pick: 0 }]).id, 'hideQuit');

const start = { jump: 'firstCampusTrip' };
assert.equal(restorePath([{ pick: 0 }]).length, 0);
assert.deepEqual(restorePath([start, { pick: 99 }]), [start]);
assert.deepEqual(restorePath([start, { jump: 'home' }]), [start]);
assert.deepEqual(storyRoute([start, { pick: 0 }], false).picks, [0, 1]);
assert.equal(storyRoute([start, { pick: 1 }], false).id, 'askCampusDirections');
assert.equal(storyRoute([start, { pick: 1 }], false).revealed, null);
assert.equal(storyRoute([start, { pick: 0 }, { pick: 1 }], false).id, 'campusCheckInWithVolunteers');
assert.equal(storyRoute([start, { pick: 2 }], false).id, 'campusParcelOfficeClosed');
const fromDorm = { id: 'askCampusDirections', pick: 0 };
assert.deepEqual(nextExperience(fromDorm, ['campus'], new Set(), new Set(['askCampusDirections'])),
  { id: 'campusFirstMeal', packId: 'campus' });
assert.deepEqual(nextExperience(fromDorm, ['campus'], new Set(), new Set(['askCampusDirections', 'campusFirstMeal'])),
  { id: 'collegeTime', packId: 'campusTime' });
for (const [id, pick, continuation] of [
  ['work', 1, 'visits'],
  ['relistGame', 0, 'publishNextGameAlone'],
  ['publishNextGameAlone', 0, 'maintainGameAfterSale'],
  ['leaveCollege', 0, 'planHighSchoolReentry'],
  ['accessibleGradExam', 0, 'listenToResearchPapers'],
  ['listenToResearchPapers', 0, 'applyForDoctorateAfterPractice'],
  ['coverInterpreter', 0, 'seekMoreInterpretingSupport'],
  ['readHandout', 0, 'acceptDoctoralRoommate'],
  ['acceptDoctoralRoommate', 0, 'filmScreenReaderWithRoommate'],
  ['campusOrders', 0, 'prepareForGraduateExamOnOneTry'],
  ['prepareForGraduateExamOnOneTry', 0, 'sendGraduateAwardHome'],
  ['dividePayForDebt', 0, 'leaveDiscountedBagInFavorites'],
  ['catSurgery', 0, 'postAboutCatsRecovery'],
  ['careWork', 0, 'signChildUpForLego'],
  ['signChildUpForLego', 0, 'recordChildsCodingLesson'],
  ['careWork', 1, 'studyBetweenChildcare'],
  ['careWork', 2, 'takeInPartnersChildren'],
  ['takeInPartnersChildren', 0, 'shareHomeAfterHospital'],
  ['rentRoom', 0, 'stayInSharedRoom'],
  ['rentRoom', 1, 'answerLandlordsMessage'],
  ['answerLandlordsMessage', 0, 'rentAgainAfterLandlordSells'],
  ['rentRoom', 2, 'reportLateNightBanging'],
  ['reportLateNightBanging', 0, 'moveWithRoommateForSafety'],
  ['moveWithRoommateForSafety', 0, 'subletBeforeYunnan'],
  ['subletBeforeYunnan', 0, 'rentDirectAfterSickLeave'],
  ['rentDirectAfterSickLeave', 0, 'answerLandlordsMessage'],
  ['abroadWork', 0, 'planMakeupStudyAfterSigning'],
  ['graduateWork', 1, 'planMakeupStudyAfterSigning'],
  ['work', 0, 'waitForFridayRide'],
  ['pickup', 1, 'waitForFridayRide'],
  ['mortgage', 1, 'meetSpareRoomTenant'],
  ['debt', 0, 'changeSpendingAfterCardDebt'],
  ['family', 1, 'studyLanguageWhileCaring'],
  ['planHighSchoolReentry', 0, 'chooseLiberalArtsCollege'],
  ['hometownBus', 0, 'learnToCookAtHome'],
  ['restartBusiness', 0, 'hireAfterRestartingBusiness'],
]) {
  const currentPacks = packIdsForExperience(null, id);
  assert.equal(afterEndScene(id, pick), continuation);
  assert.deepEqual(nextExperience({ id, pick }, currentPacks, new Set(), new Set([id])),
    { id: continuation, packId: currentPacks[0] ?? null });
}
for (const [id, pick, pack, chapter, chapterPack] of [
  ['examReturn', 0, 'learning', 'planHighSchoolReentry', 'chooseMajor'],
  ['examReturn', 1, 'learning', 'planHighSchoolReentry', 'chooseMajor'],
  ['retrieveNovel', 1, 'schoolLife', 'examReturn', 'learning'],
  ['studyForNovel', 0, 'schoolLife', 'examReturn', 'learning'],
  ['mortgage', 0, 'household', 'twoHomes', 'commute'],
  ['pickupSchool', 1, 'pickup', 'renewAfterschoolCare', null],
  ['schoolSchedule', 0, 'pickup', 'waitAtSchoolGate', null],
  ['debt', 1, 'debt', 'dividePayForDebt', null],
  ['flexShift', 0, 'pickup', 'careWork', 'pickup'],
  ['seekMoreInterpretingSupport', 0, 'access', 'readHandout', 'access'],
  ['hireAfterRestartingBusiness', 0, 'debt', 'publish', null],
  ['studyBetweenChildcare', 0, 'pickup', 'interviewAfterChildcare', 'childcare'],
  ['stayInSharedRoom', 0, 'renting', 'commuteKeepOrMove', 'moveForCommute'],
  ['meetSpareRoomTenant', 0, 'household', 'rentRoom', 'renting'],
  ['changeSpendingAfterCardDebt', 0, 'debt', 'closeSpendingAccounts', null],
  ['studyLanguageWhileCaring', 0, 'commute', 'jobWithCareTime', 'care'],
  ['waitAtSchoolGate', 0, null, 'renewAfterschoolCare', null],
  ['renewAfterschoolCare', 0, null, 'schoolMeal', 'schoolLife'],
  ['graduateWork', 0, 'chooseMajor', 'startWorkAfterOffer', 'jobGap'],
]) {
  assert.equal(afterEndScene(id, pick), null);
  const currentPacks = packIdsForExperience(pack, id);
  assert.deepEqual(nextExperience({ id, pick }, currentPacks, new Set(), new Set([id])), { id: chapter, packId: chapterPack });
  assert.notEqual(nextExperience({ id, pick }, currentPacks, new Set(), new Set([id, chapter]))?.id, chapter);
}
assert.deepEqual(nextExperience({ id: 'debt', pick: 1 }, ['debt'], new Set(), new Set(['debt']),
  new Set(['debtSales', scenes.dividePayForDebt.who])), { id: 'dividePayForDebt', packId: null });
const playedRetakes = new Set(['retakeMorning', 'coordinateClashingRetakes', 'planAfterSchoolRetakes',
  'raiseGraduateExamTarget', 'stayAfterTransfer', 'retakeAfterTransfer', 'reviewBiology']);
assert.deepEqual(nextExperience({ id: 'reviewBiology', pick: 0 }, ['college'], new Set(['college']), playedRetakes),
  { id: 'prepareRetakes', packId: 'college' });
const playedInterpreterAndDorm = new Set(['seekMoreInterpretingSupport', 'readHandout',
  'acceptDoctoralRoommate', 'filmScreenReaderWithRoommate']);
assert.deepEqual(nextExperience({ id: 'filmScreenReaderWithRoommate', pick: 0 }, ['access'],
  new Set(['access']), playedInterpreterAndDorm), { id: 'commuteStudy', packId: 'access' });
assert.deepEqual(nextExperience({ id: 'weather', pick: 0 }, ['commute'], new Set(), new Set(['weather'])),
  { id: 'home', packId: 'commute' });
assert.deepEqual(nextExperience({ id: 'askForPhysicsPaper', pick: 0 }, ['college'], new Set(),
  new Set(['askForPhysicsPaper'])), { id: 'collegeChange', packId: 'college' });
const laterRentAlreadyPlayed = new Set(['moveWithRoommateForSafety', 'answerLandlordsMessage']);
assert.notEqual(nextExperience({ id: 'moveWithRoommateForSafety', pick: 0 }, ['renting'], new Set(),
  laterRentAlreadyPlayed, new Set(['directRent'])).id, 'subletBeforeYunnan');
const weekendVisits = { id: 'visits', pick: 0 };
const previousCommutes = new Set(['settle', 'visits']);
assert.equal(nextExperience(weekendVisits, ['commute'], new Set(), previousCommutes).id, 'home');
assert.equal(nextExperience(weekendVisits, ['commute'], new Set(), previousCommutes,
  new Set(['bj', 'sj'])).id, 'weekly');
const savedStation = { version: 3, pack: 'campus', path: [start, { pick: 0 }] };
assert.deepEqual(restore({ privateContent: savedStation }).path, [start, { pick: 0 }, { pick: 0 }]);
assert.deepEqual(restore({ privateContent: { ...savedStation, playerChoices: true } }).path, savedStation.path);
assert.deepEqual(restore({ privateContent: savedStation }).archivedPaths, []);
const archivedCampus = [start, { pick: 0 }, { pick: 0 }];
const archiveWithoutActiveStory = {
  privateContent: {
    version: 3, path: [], playerChoices: true, collegeTimeIncludesGameReset: true,
    archivedPaths: [archivedCampus, [start, { pick: 0 }], [...archivedCampus, { pick: 99 }]],
  },
};
assert.deepEqual(restore(archiveWithoutActiveStory).archivedPaths, [archivedCampus]);

const gameOpening = [{ jump: 'collegeTime' }, { pick: 1 }];
assert.equal(storyRoute(gameOpening, false).id, 'uninstallCollegeGames');
assert.equal(storyRoute([...gameOpening, { pick: 0 }], false).id, 'retakeClasses');
const oldStudyPath = [...gameOpening, { pick: 0 }, { pick: 1 }];
const oldStudyLabels = [scenes.collegeTime.choices[1][0], scenes.retakeClasses.choices[0][0],
  scenes.retakeMorning.choices[1][0]];
const oldStudySave = { version: 3, pack: 'campusTime', path: oldStudyPath, playerChoices: true,
  alternateRoute: { id: 'retakeMorning', fork: 2, path: [...gameOpening, { pick: 0 }, { pick: 0 }], closed: false } };
const restoredStudy = restore({ privateContent: oldStudySave, modelContent: { choices: oldStudyLabels } });
assert.deepEqual(locate(restoredStudy.path).steps.map(step => step.label),
  [oldStudyLabels[0], scenes.uninstallCollegeGames.choices[0][0], ...oldStudyLabels.slice(1)]);
assert.equal(restoredStudy.alternateRoute.fork, 3);
assert.equal(locate(restoredStudy.alternateRoute.path).id, 'coordinateClashingRetakes');
const oldFinishedStudy = [...gameOpening, ...Array.from({ length: 5 }, () => ({ pick: 0 }))];
const restoredJournal = restore({ privateContent: { ...oldStudySave, path: [{ jump: 'courseRefund' }],
  alternateRoute: null, completed: [{ path: oldFinishedStudy, pack: 'campusTime', alternateRoute: null }] } });
assert.equal(restoredJournal.completed.length, 1);
assert.equal(locate(restoredJournal.completed[0].path).steps.length, 7);
const newStudy = { ...oldStudySave, collegeTimeIncludesGameReset: true, alternateRoute: null,
  path: [...gameOpening, { pick: 0 }] };
assert.equal(locate(restore({ privateContent: newStudy }).path).id, 'retakeClasses');
console.log('Route baseline verified', baseline);

for (const { id: start } of entries) {
  let next = { id: start, packId: null };
  const played = new Set();
  const playedPeople = new Set();
  const previousPacks = new Set();
  while (next) {
    assert.ok(!played.has(next.id), next.id);
    const path = [{ jump: next.id }];
    let route = storyRoute(path, false);
    while (route.id) {
      path.push({ pick: route.picks[0] });
      route = storyRoute(path, false);
    }
    for (const step of route.steps) {
      played.add(step.id);
      playedPeople.add(step.who);
    }
    const currentPacks = packIdsForExperience(next.packId, next.id);
    const candidate = nextExperience(route.steps.at(-1), currentPacks, previousPacks, played, playedPeople);
    for (const pack of currentPacks) previousPacks.add(pack);
    next = candidate;
  }
  assert.equal(played.size, directory.size, start);
}
console.log('Continuous play reaches the full catalog from all directory entries');
