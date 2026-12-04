import assert from 'node:assert/strict';
import catalog from '../src/catalog.json' with { type: 'json' };
import { continuationContexts } from '../src/continuationContexts.ts';
import { experiencePacks, people, scenes } from '../src/data.ts';
import { entries, featuredOpeningCandidates, nextExperience, nextIndependentOpening, packIdsForExperience, packsForScene, relatedExperience, suggestedExperiences } from '../src/directory.ts';
import { stepSources } from '../src/experience.ts';
import { afterEndScene, choiceDetail, choicePerson, choiceTransitionContext, locate, nextScene, restorePath, storyRoute } from '../src/routes.ts';
import { restore, save } from '../src/storage.ts';
import formerMultiStepFallbacks from './fixtures/former-multi-step-fallbacks.json' with { type: 'json' };
import remainingRoutes from './fixtures/remaining-routes.json' with { type: 'json' };

const directory = new Set(entries.map(({ id }) => id));
const continuationKeys = new Set(Object.keys(continuationContexts));
const codingSources = stepSources({ id: 'recordChildsCodingLesson', pick: 0, who: 'oldPC' });
assert.equal(codingSources[0].url, 'https://www.jiemian.com/article/3544551.html');
assert.equal(codingSources[0].passage, scenes.recordChildsCodingLesson.passages[0]);
assert.equal(codingSources[1].url, people.oldPC[1]);
assert.equal(codingSources[1].passage, undefined);
assert.equal(directory.size, entries.length);
assert.deepEqual([...directory].sort(), Object.keys(scenes).sort());
assert.deepEqual(new Set(featuredOpeningCandidates.map(({ stage }) => stage)), new Set(entries.map(({ stage }) => stage)));
for (const { id } of featuredOpeningCandidates) {
  assert.ok(new Set(scenes[id].choices.map(([, , outcome]) => outcome)).size > 1, id);
}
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
    if (scene.choices.length > 1) assert.ok(choiceDetail(id, pick).trim(), `${id}:${pick}`);
    const path = [{ jump: id }, { pick }];
    const continuation = afterEndScene(id, pick);
    const destination = target ?? continuation;
    if (destination) {
      const { steps: [previous] } = locate(path);
      const nextPath = target ? path : [{ jump: destination }];
      const { picks } = locate(nextPath);
      assert.ok(picks.some(nextPick => choicePerson(scenes[destination], nextPick) === previous.who), `${id}:${pick}`);
      for (const nextPick of picks) {
        const { steps } = locate([...nextPath, { pick: nextPick }]);
        const step = steps.at(-1);
        const premise = choiceTransitionContext(step, previous);
        if (step.who === previous.who) assert.equal(premise, '', `${destination}:${nextPick}`);
        else assert.ok(premise.trim(), `${destination}:${nextPick}`);
      }
    }
  }
  for (const previous of scene.compareAfter ?? []) {
    assert.ok(directory.has(previous), id);
  }
  for (const [pick, target] of Object.entries(scene.afterEnd ?? {})) {
    assert.equal(afterEndScene(id, Number(pick)), target, id);
    const key = id + ':' + pick;
    assert.ok(continuationContexts[key]?.trim(), key);
    continuationKeys.delete(key);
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
  for (const [pick, url] of Object.entries(scene.passageSources ?? {})) {
    const index = Number(pick);
    assert.ok(scene.passages?.[index]?.trim(), `${id}:${pick} has no passage for its source override`);
    const [source] = stepSources({ id, pick: index, who: choicePerson(scene, index) });
    assert.equal(source.url, url, `${id}:${pick} passage source`);
  }
}
assert.equal(continuationKeys.size, 0, [...continuationKeys].join(', '));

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
      const ending = steps.at(-1);
      const next = nextExperience(ending, packIdsForExperience(null, route[0].jump), played);
      if (next) {
        assert.ok(!played.has(next.id), next.id);
        assert.ok([afterEndScene(ending.id, ending.pick), scenes[ending.id].nextChapter?.[ending.pick]].includes(next.id));
      }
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
assert.deepEqual(baseline, { packs: 35, starts: 102, packScenes: 247,
  directory: 301, endings: 546, prefixes: 1209 });
for (const id of directory) assert.ok(packsForScene(id).length > 0, id);

const allChoices = new Set(entries.flatMap(({ id }) => scenes[id].choices.map((_, pick) => id + ':' + pick)));
let journeyEndings = 0;
function verifyJourneyOpenings(path, earlierSteps = [], pack = null) {
  const { id, steps, picks } = locate(path);
  if (id) {
    for (const pick of picks) verifyJourneyOpenings([...path, { pick }], earlierSteps, pack);
    return;
  }
  const ending = steps.at(-1);
  const journey = [...earlierSteps, ...steps];
  const visited = new Set(journey.map(step => step.id));
  const currentPacks = packIdsForExperience(pack, path[0].jump);
  const continuation = nextExperience(ending, currentPacks, visited);
  if (continuation) {
    verifyJourneyOpenings([{ jump: continuation.id }], journey, continuation.packId);
    return;
  }
  journeyEndings++;
  const related = relatedExperience(ending, currentPacks, visited);
  const label = path[0].jump + ' → ' + ending.id + ':' + ending.pick;
  const playedChoices = new Set(journey.map(step => step.id + ':' + step.pick));
  const unplayed = suggestedExperiences(ending, currentPacks, visited, new Set(), playedChoices);
  const exhausted = suggestedExperiences(ending, currentPacks, visited, directory, allChoices);
  const fallback = nextIndependentOpening(ending, visited, directory);
  assert.ok(fallback && !visited.has(fallback.id), 'No independent opening after ' + label);
  assert.ok(scenes[fallback.id].choices.every((_, pick) => choicePerson(scenes[fallback.id], pick) !== ending.who));
  assert.ok(related || unplayed.length, 'No opening after ' + label);
  assert.ok(exhausted.length, 'No opening with previous history after ' + label);
  assert.ok(exhausted.every(option => option.revisit), label);
  for (const { id, pick, label: title, detail } of unplayed) {
    assert.ok(directory.has(id) && title && detail, label);
    if (pick !== undefined) assert.notEqual(choicePerson(scenes[id], pick), ending.who, label);
  }
}
for (const id of directory) verifyJourneyOpenings([{ jump: id }]);
assert.equal(journeyEndings, 573);

for (const [id, person, later = null] of [
  ['takeKitten', 'kittenFoster'],
  ['pregnantCommute', 'keepBusDuringPregnancy'],
  ['careHomeRoom', 'homeCareTeacher'],
  ['jobAfterRetakeExam', 'repeatShuExam'],
  ['leaveCollege', 'majorGraduateSwitch'],
  ['firstLayoff', 'transferAfterTeamClosure'],
  ['payInternRent', 'internHotelSwitch', 'rentAfterHotelInternship'],
  ['campusParcelOfficeClosed', 'campusParcelWithHelp'],
  ['flexShift', 'returnWithLateCare', 'tryEarlierShiftAfterCare'],
  ['sendGraduateAwardHome', 'fundPrototypeTests'],
  ['borrowPC', 'schoolCodingLab', 'submitCodingCampGame'],
  ['readHandout', 'requestSlidesBeforeClass', 'teachAfterStudyingInFudan'],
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
  assert.equal(afterEndScene(id, 1), later, id);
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
const hikeEnding = mountainBus.steps.at(-1);
const hikeScenes = new Set(mountainBus.steps.map(({ id }) => id));
assert.equal(nextIndependentOpening(hikeEnding, hikeScenes, new Set())?.id, 'rerouteAfterSijingClosure');
assert.equal(nextIndependentOpening(hikeEnding, hikeScenes, new Set(['rerouteAfterSijingClosure']))?.id, 'weather');
assert.equal(nextIndependentOpening(hikeEnding, hikeScenes,
  new Set(['rerouteAfterSijingClosure', 'weather', 'rail']))?.id, 'rerouteAfterSijingClosure');
const refundEnding = locate([{ jump: 'courseRefund' }, { pick: 0 }]).steps.at(-1);
assert.equal(nextIndependentOpening(refundEnding, new Set(['courseRefund']), new Set())?.id,
  'respondToDaycareRefundTerms');
assert.equal(nextIndependentOpening(refundEnding, new Set(['courseRefund']),
  new Set(['describeSignedDaycareTerms', 'courseRefund']))?.id, 'settleNurseryRefundThroughMediation');
const fosterEnding = locate([{ jump: 'takeKitten' }, { pick: 1 }]).steps.at(-1);
assert.equal(nextIndependentOpening(fosterEnding, new Set(['takeKitten']), new Set())?.id, 'catSurgery');
const recovery = { id: 'postAboutCatsRecovery', who: scenes.postAboutCatsRecovery.who };
assert.equal(nextIndependentOpening(recovery, new Set(['takeKitten', 'catSurgery', recovery.id]), new Set())?.id,
  'writeAfterYogaTrial');
const reunion = locate([{ jump: 'reconnectAfterReply' }, { pick: 0 }]).steps.at(-1);
const reunionHistory = new Set(['reconnect', 'reconnectAfterReply']);
assert.equal(suggestedExperiences(reunion, ['reconnect'], new Set([reunion.id]), reunionHistory)[0]?.id, 'visits');
for (const id of ['firstHoliday', 'holiday']) {
  for (const [pick] of scenes[id].choices.entries()) {
    const ending = locate([{ jump: id }, { pick }]).steps.at(-1);
    assert.equal(nextIndependentOpening(ending, new Set([id]), new Set())?.id, 'visits');
  }
}
for (const [scene, pick, next] of [
  ['filmScreenReaderWithRoommate', 0, 'navigateCampusAfterDoctoralAdmission'],
  ['navigateCampusAfterDoctoralAdmission', 0, 'acceptDoctoralRoommate'],
  ['describeSignedDaycareTerms', 0, 'courseRefund'],
  ['leaveAfterWedding', 0, 'dividePayForDebt'],
  ['boardLineTwoAtXujing', 0, 'weather'],
  ['runway', 1, 'siblingsNeedHelp'],
  ['hideQuit', 0, 'dontTellGrandma'],
  ['jobAfterRetakeExam', 1, 'changeAdvisor'],
  ['schoolMeal', 0, 'mealAtSchool'],
  ['schoolMeal', 1, 'mealAtSchool'],
  ['recordChildsCodingLesson', 0, 'submitCodingCampGame'],
  ['publishNextGameAlone', 2, 'launchUpdate'],
  ['careHomeRoom', 0, 'latePartner'],
]) {
  const ending = locate([{ jump: scene }, { pick }]).steps.at(-1);
  const packs = packIdsForExperience(null, scene);
  assert.equal(suggestedExperiences(ending, packs, new Set([scene]), new Set())[0]?.id, next, scene);
}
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
assert.deepEqual(nextExperience(fromDorm, ['campus'], new Set(['askCampusDirections'])),
  { id: 'campusFirstMeal', packId: 'campus' });
assert.deepEqual(nextExperience(fromDorm, ['campus'], new Set(['askCampusDirections', 'campusFirstMeal'])),
  null);
for (const [id, pick, continuation] of [
  ['work', 1, 'visits'],
  ['relistGame', 0, 'publishNextGameAlone'],
  ['releaseSeveredSteel', 0, 'reusePrototypeForEchoPointNova'],
  ['applyForDoctorateAfterPractice', 0, 'navigateCampusAfterDoctoralAdmission'],
  ['jobAfterRetakeExam', 0, 'weighOffersAfterRetakeExam'],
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
  assert.deepEqual(nextExperience({ id, pick }, currentPacks, new Set([id])),
    { id: continuation, packId: currentPacks[0] ?? null });
}
for (const [id, pick, pack, chapter, chapterPack] of [
  ['examReturn', 0, 'learning', 'planHighSchoolReentry', 'chooseMajor'],
  ['examReturn', 1, 'learning', 'planHighSchoolReentry', 'chooseMajor'],
  ['mortgage', 0, 'household', 'twoHomes', 'commute'],
  ['pickupSchool', 1, 'pickup', 'renewAfterschoolCare', 'pickup'],
  ['schoolSchedule', 0, 'pickup', 'waitAtSchoolGate', 'pickup'],
  ['debt', 1, 'debt', 'dividePayForDebt', 'debt'],
  ['flexShift', 0, 'pickup', 'careWork', 'pickup'],
  ['studyBetweenChildcare', 0, 'pickup', 'interviewAfterChildcare', 'childcare'],
  ['changeSpendingAfterCardDebt', 0, 'debt', 'closeSpendingAccounts', 'debt'],
  ['studyLanguageWhileCaring', 0, 'commute', 'jobWithCareTime', 'care'],
  ['waitAtSchoolGate', 0, null, 'renewAfterschoolCare', 'pickup'],
]) {
  assert.equal(afterEndScene(id, pick), null);
  const currentPacks = packIdsForExperience(pack, id);
  assert.equal(nextExperience({ id, pick }, currentPacks, new Set([id])), null);
  assert.deepEqual(relatedExperience({ id, pick }, currentPacks, new Set([id])), { id: chapter, packId: chapterPack });
  assert.notEqual(relatedExperience({ id, pick }, currentPacks, new Set([id, chapter]))?.id, chapter);
}
// These choices previously fell through to a directory recommendation after one action.
const oneChoiceStops = {
  collegeChange: [1], highSchoolAfterExam: [0, 1, 2], schoolTrack: [0, 1],
  migrantSchool: [0, 1, 2], uniform: [0, 1], examAccess: [0, 1], gradExam: [0, 1],
  afterPhD: [0, 1], changeAdvisor: [0, 1], extendStudy: [0], abroadWork: [1],
  firstLayoff: [1], afterHometown: [1], hometownIncome: [0, 1], leave: [2], runway: [0, 1],
  signPublisher: [0], firstHoliday: [0, 1, 2], parenthood: [0, 1], unexpectedBaby: [0, 1],
  pregnantCommute: [1], returnFromLeave: [0, 1], acceptPartnerSalary: [1],
  moveOutForRent: [0], home: [1], rail: [0, 1], visits: [0, 1], elderDay: [0, 1],
  retireClass: [2], retireTeach: [0, 1], elderTrust: [1], careHomeRoom: [0, 1],
  latePartner: [0, 1], communityWard: [0, 1], sortKeepsakes: [0], reconnect: [1],
  reconnectAfterReply: [0, 1], mountain: [0, 1], takeKitten: [1],
};
let shortRoutes = 0;
for (const [id, picks] of Object.entries(oneChoiceStops)) {
  for (const pick of picks) {
    const route = locate([{ jump: id }, { pick }]);
    assert.equal(route.id, null);
    assert.equal(route.steps.length, 1);
    const packs = packIdsForExperience(null, id);
    assert.ok(packs.length, id);
    for (const pack of packs) {
      assert.equal(nextExperience({ id, pick }, [pack], new Set([id])), null, id);
    }
    shortRoutes++;
  }
}
const recoveredShortRoutes = [
  ['borrowPC', 1, 'submitCodingCampGame'], ['flexShift', 1, 'tryEarlierShiftAfterCare'],
  ['signPublisher', 1, 'releaseSeveredSteel'], ['delayCourse', 0, 'askAboutDiscontinuedCourse'],
  ['home', 0, 'tryDailyFromZhangjiakou'], ['weekly', 0, 'moveReturnToMonday'],
  ['daily', 0, 'buyCarAfterPublicTransit'], ['reconnect', 0, 'reconnectAfterReply'],
  ['payInternRent', 1, 'rentAfterHotelInternship'], ['settle', 0, 'addFamilyTripsAfterMove'],
  ['afterHometown', 0, 'learnToCookAtHome'],
  ['coverPhd', 0, 'setDeliveryShiftLimit'], ['chooseSinging', 0, 'startChoirAfterRetirement'],
];
function historicalTarget(ending, packs, played) {
  return nextExperience(ending, packs, played) ?? (scenes[ending.id].nextChapter?.[ending.pick]
    ? relatedExperience(ending, packs, played) : null);
}
function historicalGameChoices(opening, choices) {
  return ['learnGame', 'leave'].includes(opening) && choices.length > 1 && choices[0] === 0
    ? [choices[0], 0, ...choices.slice(1)] : choices;
}
for (const [id, pick, target] of recoveredShortRoutes) {
  const route = locate([{ jump: id }, { pick }]);
  const next = historicalTarget(route.steps.at(-1), packIdsForExperience(null, id), new Set([id]));
  assert.equal(next?.id, target);
  if (id !== 'reconnect') assert.equal(scenes[target].who, route.steps.at(-1).who);
  assert.equal(nextExperience({ id, pick }, [next.packId].filter(Boolean), new Set([id, target])), null);
}
assert.equal(shortRoutes + recoveredShortRoutes.length, 78);
console.log('Short routes verified', { stop: shortRoutes, continue: recoveredShortRoutes.length });

// The fixture records pack routes with at least two actions and a directory fallback at e8270ed.
const multiStepChapters = new Map([
  ['exploreYoga:0', 'writeAfterYogaTrial'],
  ['launchOutage:0', 'patchAfterEastshadeLaunch'],
  ['readHandout:1', 'teachAfterStudyingInFudan'],
  ['tryContest:0', 'chooseLanguageStudiesAfterContest'],
  ['pickup:0', 'workFromHomeAfterTyphoon'],
  ['raiseGraduateExamTarget:0', 'attendInstituteInterviews'],
  ['considerProductRoleAtHiringFair:0', 'signProductRoleAfterInterview'],
  ['interviewAfterChildcare:0', 'acceptAgencyJobAfterChildcare'],
]);
const reviewedMultiStep = { samePerson: 0, sameQuestion: 0, stop: 0 };
for (const [pack, start, oldChoices, previousEnd, previousPick] of formerMultiStepFallbacks) {
  const choices = historicalGameChoices(start, oldChoices);
  const path = [{ jump: start }];
  for (const pick of choices) {
    const position = locate(path);
    if (!position.id) break;
    assert.ok(position.picks.includes(pick), `${pack}/${start}/${position.id}`);
    path.push({ pick });
  }
  const route = locate(path);
  const ending = route.steps.at(-1);
  const key = `${previousEnd}:${previousPick}`;
  assert.equal(route.id, null, key);
  if (key === 'settle:0') {
    assert.deepEqual([ending.id, ending.pick, route.steps.length], ['distance', 0, choices.length - 1]);
  } else {
    assert.deepEqual([ending.id, ending.pick, route.steps.length], [previousEnd, previousPick, choices.length]);
  }
  const played = new Set(route.steps.map(step => step.id));
  const next = historicalTarget(ending, packIdsForExperience(pack, start), played);
  const target = multiStepChapters.get(key);
  assert.equal(next?.id, target, key);
  if (!target) {
    reviewedMultiStep.stop++;
  } else if (key === 'interviewAfterChildcare:0') {
    assert.notEqual(scenes[target].who, ending.who);
    assert.ok(scenes[target].chapterOpening);
    reviewedMultiStep.sameQuestion++;
  } else {
    assert.equal(afterEndScene(ending.id, ending.pick), target);
    assert.equal(scenes[target].who, ending.who);
    reviewedMultiStep.samePerson++;
  }
  if (target) {
    const finished = locate([{ jump: target }, { pick: 0 }]);
    assert.equal(finished.id, null, target);
    assert.equal(nextExperience(finished.steps.at(-1), [next.packId].filter(Boolean), played)?.id,
      target === 'chooseLanguageStudiesAfterContest' ? 'leaveConsultingForChildcare' : undefined);
  }
}
assert.deepEqual(reviewedMultiStep, { samePerson: 11, sameQuestion: 1, stop: 94 });
console.log('Multi-step routes verified', reviewedMultiStep);

// Directory routes outside the first two reviews, captured before this pass at 766b3ef.
const recordedFollowups = new Map([
  ['jobAfterRetakeExam:0', 'weighOffersAfterRetakeExam'],
  ['applyForDoctorateAfterPractice:0', 'navigateCampusAfterDoctoralAdmission'],
  ['releaseSeveredSteel:0', 'reusePrototypeForEchoPointNova'],
  ['chooseLanguageStudiesAfterContest:0', 'leaveConsultingForChildcare'],
]);
const removedDetours = new Set([
  'renewAfterschoolCare:0', 'schoolMeal:0', 'schoolMeal:1', 'graduateWork:0',
  'planMakeupStudyAfterSigning:0', 'stayInSharedRoom:0', 'rentAgainAfterLandlordSells:0',
  'meetSpareRoomTenant:0', 'shareHomeAfterHospital:0', 'recordChildsCodingLesson:0',
  'seekMoreInterpretingSupport:0', 'hireAfterRestartingBusiness:0', 'studyForNovel:0', 'retrieveNovel:1',
]);
const remainingReview = { samePersonAdded: 0, continuationKept: 0, stop: 0, detourRemoved: 0 };
for (const [opening, oldChoices, id, pick, previous] of remainingRoutes) {
  const choices = historicalGameChoices(opening, oldChoices);
  const path = restorePath([{ jump: opening }, ...choices.map(pick => ({ pick }))]);
  const route = locate(path);
  const ending = route.steps.at(-1);
  const key = `${id}:${pick}`;
  assert.equal(route.id, null, key);
  assert.equal(route.steps.length, choices.length, key);
  assert.deepEqual([ending.id, ending.pick], [id, pick], key);
  const played = new Set(route.steps.map(step => step.id));
  const next = historicalTarget(ending, packIdsForExperience(null, opening), played);
  const followup = recordedFollowups.get(key);
  if (followup) {
    assert.equal(next?.id, followup, key);
    assert.equal(scenes[followup].who, ending.who, key);
    const finished = locate([{ jump: followup }, { pick: 0 }]);
    assert.equal(finished.id, followup === 'leaveConsultingForChildcare' ? 'signChildUpForLego' : null, key);
    assert.ok(finished.steps[0].consequence);
    remainingReview.samePersonAdded++;
  } else if (removedDetours.has(key)) {
    assert.ok(previous, key);
    assert.equal(next, null, key);
    remainingReview.detourRemoved++;
  } else {
    assert.equal(next?.id ?? null, previous, key);
    remainingReview[previous ? 'continuationKept' : 'stop']++;
  }
}
assert.deepEqual(remainingReview, { samePersonAdded: 10, continuationKept: 83, stop: 31, detourRemoved: 16 });
console.log('Remaining routes verified', remainingReview);

const holidayCases = id => scenes[id].choices.map((choice, pick) => [choicePerson(scenes[id], pick), choice[2]]).sort();
assert.deepEqual(holidayCases('firstHoliday'), holidayCases('holiday'));
for (const [id, pick, other, otherPick] of [
  ['family', 0, 'settle', 0], ['distance', 0, 'addFamilyTripsAfterMove', 0],
  ['fatherCare', 0, 'quitForCare', 0], ['runway', 1, 'noonJob', 0],
  ['afterHometown', 0, 'hometownBus', 0], ['graduateWork', 1, 'abroadWork', 0],
  ['publish', 0, 'portGame', 0], ['publish', 1, 'launchGame', 0],
  ['pickup', 1, 'work', 0], ['settle', 1, 'home', 1],
  ['careWork', 0, 'leaveConsultingForChildcare', 0],
]) {
  const first = locate([{ jump: id }, { pick }]).steps[0];
  const second = locate([{ jump: other }, { pick: otherPick }]).steps[0];
  assert.equal(first.who, second.who, id);
  assert.equal(first.consequence, second.consequence, id);
}
assert.equal(relatedExperience({ id: 'home', pick: 1 }, ['commute'], new Set(['home']))?.id, 'visits');
assert.equal(nextExperience({ id: 'home', pick: 1 }, ['commute'], new Set(['home'])), null);

for (const opening of ['leave', 'learnGame']) {
  const oldGame = [{ jump: opening }, { pick: 0 }, { pick: 0 }, { pick: 0 }, { pick: 0 }];
  const game = { version: 3, path: oldGame, playerChoices: true, closed: true,
    archivedPaths: [oldGame], completed: [{ path: oldGame }],
    alternateRoute: { id: 'portGame', fork: 1, path: oldGame, closed: false } };
  const labels = [scenes[opening].choices[0][0], scenes.portGame.choices[0][0],
    scenes.waitRelist.choices[0][0], scenes.relistGame.choices[0][0]];
  const migrated = restore({ privateContent: game, modelContent: { choices: labels } });
  assert.deepEqual(locate(migrated.path).steps.map(step => step.id),
    [opening, 'switchToUnityAfterDelisting', 'portGame', 'waitRelist', 'relistGame']);
  assert.equal(migrated.alternateRoute.fork, 2);
  assert.deepEqual(migrated.archivedPaths, [migrated.path]);
  assert.deepEqual(migrated.completed[0].path, migrated.path);
  const fromCurrent = restore({ privateContent: { ...game, path: migrated.path, includesGameEngineSwitch: true } });
  assert.deepEqual(fromCurrent.path, migrated.path);
}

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

// A journey can revisit openings across many packs, including on a parked branch.
{
  const chapter = { path: archivedCampus, pack: 'campus', alternateRoute: null, endsPack: true };
  const recent = { path: [{ jump: 'uniform' }, { pick: 1 }], pack: 'schoolLife', alternateRoute: null };
  const completed = [...Array(entries.length).fill(chapter), recent];
  const progress = { ...savedStation, completed, closed: false };
  const saved = { ...progress, playerChoices: true, savedRoutes: [{ id: 1, progress }] };
  const restored = restore({ privateContent: saved });
  assert.deepEqual(restored.completed, completed);
  assert.deepEqual(restored.savedRoutes[0].progress.completed, completed);
}

const housingPrefix = [{ jump: 'family' }, { pick: 0 }, { pick: 0 }];
const oldHousing = [...housingPrefix, { pick: 0 }];
const archivedHousing = [{ jump: 'settle' }, { pick: 0 }];
const savedHousing = { version: 3, path: oldHousing, playerChoices: true };
const restoredHousing = restore({ privateContent: savedHousing });
assert.deepEqual(restoredHousing.path, housingPrefix);
assert.deepEqual(restoredHousing.archivedPaths, [archivedHousing]);
const housingJournal = restore({ privateContent: { ...savedHousing, path: [], archivedPaths: [oldHousing] } });
assert.deepEqual(housingJournal.archivedPaths, [archivedHousing, housingPrefix]);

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
// Named actions and their metadata keep their meaning when the author edits or reorders them.
{
  const solo = [{ jump: 'firstCampusTrip' }, { pick: 0 }, { pick: 0 }];
  const brother = [{ jump: 'firstCampusTrip' }, { pick: 1 }, { pick: 0 }];
  const alternateRoute = { path: brother, id: 'firstCampusTrip', fork: 0, closed: false };
  const soloVisit = { path: solo, chosen: true, previousPath: brother };
  const progress = { path: solo, pack: 'campus', alternateRoute, closed: false, completed: [] };
  let snapshot;
  globalThis.window = { openai: { setWidgetState(saved) { snapshot = saved; } } };
  try {
    save({
      ...progress, stage: 0, previousPacks: [], activeRouteId: 0, lastRouteId: 1,
      archivedPaths: [solo], archivedJourneys: [[brother]], visits: [soloVisit],
      savedRoutes: [{ id: 1, progress: { ...progress, path: brother, alternateRoute: null } }],
    });
  } finally {
    delete globalThis.window;
  }
  assert.deepEqual(restorePath([solo[0], { pick: '0' }]), [solo[0]]);
  assert.deepEqual(snapshot.privateContent.path, [
    solo[0], { pick: 0, choiceId: 'explainTrainPlans' }, { pick: 0, choiceId: 'meetRoommate' },
  ]);
  const numericSnapshot = JSON.parse(JSON.stringify(snapshot, (key, value) => key === 'choiceId' ? undefined : value));
  const originalScenes = { firstCampusTrip: scenes.firstCampusTrip, campusRideFromStation: scenes.campusRideFromStation };
  const rawOpening = catalog.scenes.firstCampusTrip;
  const rawStation = catalog.scenes.campusRideFromStation;
  const openingChoices = rawOpening.choices;
  const stationChoices = rawStation.choices;
  try {
    rawOpening.choices = [openingChoices[1], openingChoices[2], { ...openingChoices[0], label: openingChoices[0].label + '。' }];
    rawStation.choices = [...stationChoices].reverse();
    const reordered = await import('../src/data.ts?reordered-campus-options');
    for (const id of Object.keys(originalScenes)) scenes[id] = reordered.scenes[id];
    const movedSolo = [solo[0], { pick: 2 }, { pick: 1 }];
    const movedBrother = [brother[0], { pick: 0 }, { pick: 0 }];
    assert.equal(choiceDetail('firstCampusTrip', 2), openingChoices[0].condition);
    assert.equal(scenes.campusRideFromStation.passages[1], stationChoices[0].passage);
    for (const saved of [snapshot, numericSnapshot]) {
      const restored = restore(saved);
      assert.deepEqual(restored.path, movedSolo);
      assert.deepEqual(restored.alternateRoute.path, movedBrother);
      assert.deepEqual(restored.savedRoutes[0].progress.path, movedBrother);
      assert.deepEqual(restored.archivedPaths, [movedSolo]);
      assert.deepEqual(restored.archivedJourneys, [[movedBrother]]);
      assert.deepEqual(restored.visits, [{ path: movedSolo, previousPath: movedBrother, chosen: true }]);
    }
  } finally {
    rawOpening.choices = openingChoices;
    rawStation.choices = stationChoices;
    Object.assign(scenes, originalScenes);
  }
}

console.log('Route baseline verified', baseline);
