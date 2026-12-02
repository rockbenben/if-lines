(() => {
  if (new URLSearchParams(location.search).get('view') !== 'story') {
    const covers = ["firstCampusTrip-Dl_lABX-jJG1wMCM","quitForChild-JRHEWvmaVLRIq-o0","grandparentsFirst-BRTG97CWK40kJ8_9","separateChildcare-CauMTFYuVyhutotU","acceptAgencyJobAfterChildcare-DyE40SMTFFiKxwFX","major-DVDTRGH2CjaK8f0C","retakeClasses-m0r_tfOpHhF3dtMh","collegeChange-CiOTQkY064WEECqd","stayAfterTransfer-B6sK7Ub5OHQUhkFU","prepareRetakes-l8cfMaQ_abaLdlFE","delayCourse-BlBGKKmV-ZYdKYm3","highSchoolAfterExam-uZSWjJl9Xfybvsvh","schoolTrack-DtGQXAz4ZH4bBXGJ","migrantSchool-CzXDlaaz94NZzWjD","homeRadio-q8AQH1ZZfYJwF-YV","borrowPC-CZVw67Vkyiw27I5m","examReturn-3l3p17rwwal6zZs4","pickupSchool-B7G_pCttUMn4gJJs","careWork-ePNOa4FtE-6nz_Kp","flexShift-BgFvYYosn9yJtb1Y","waitAtSchoolGate-D07cKUpNKXV-XjBm","renewAfterschoolCare-DdIMD3SBqmktmXP8","uniform-Bc_LZyq0I3qsvOP1","schoolMeal-Cicp1iA-zfa8heyL","retrieveNovel-v0cg4_D_70vOt-0W","undercut-ycFGaPFbRidwSTlU","blindHighSchool-Zh7WNUEiuAZjPMoD","askInterpreter-COAqhztcdoUhPYQd","examAccess-DsMRZkxL5lSJRb8A","commuteStudy-mq45kJ3RPLNUWKel","applyLoan-CjSWKcTYAzxTjiQk","canteenJob-COVn_gjPkdIF-yvo","collegeTime-DgtUmIgIV9YwIdAu","gradExam-DYLrJx-X2p334Rmo","afterPhD-CVrkXQHzJfA8ujsm","changeAdvisor-BTeiMz8L6jPdKYYp","extendStudy-BF4NrOXr6Pln7tCJ","coverPhd-Dx4nSSNrD4g-ucwV","abroadWork-BdMZz34WpP_3wStO","graduateWork-C-JHCjynLB-rIMU4","firstLayoff-CJW4QPYAW4BdADGF","afterHometown-BSEJl2SrqEqdGSeQ","hometownIncome-C7q_e4Jktm0pETVX","leaveOrSearch-Cw1V3I9h0W0GIT3j","quitAfterTenYears-Gw31VSxcDRVFWuGm","searchAfterQuitting-C9qsL6o3pLDDxVg8","leave-bhRuCIsEPq4g42LS","runway-D7nR4VF8RLJOmrM4","tryModel-C3NDs_ahIlJcXJ9G","signPublisher-C63RQCjE_YLX9WMm","launchGame-CPnFrDmX9rN0gCtW","learnGame-R8Ne8qj59PYTLOnA","publish-vesVcB_suZO-Y6yu","debt-BpEZc6-6-BLQeF__","salesAfterDebt-CirT5CIw00VyukWP","dividePayForDebt-Cf30rV5gO3o3zEGo","closeSpendingAccounts-DmUOnC05LoI8Q2U_","leaveDiscountedBagInFavorites-CsvENKaC0FryASXX","marriage-D763XLwpWF_L8Vdt","extraWeddingCost-cpfKKof2cK0AzxSe","firstHoliday-UybmCh-kxlsCBwNm","holiday-D9OyYEhf7TJM_XFM","parenthood-DjDOsC0qw2FaHl74","unexpectedBaby-CAjO2FoUfBb4Hske","pregnantCommute-Bz3WSr-zFT3gKtnD","returnFromLeave-Be1zHbxNNvmZ2mJ_","acceptPartnerSalary-BWVLcXA4-hgR6CNP","limitFamilySupport-8Hio1svyRcC1IfWa","mortgage-B19MJz5RQne744cz","rentRoom-CAIu21F5aW2iIebQ","payInternRent-DxPw17wXWsFgfRHz","commuteKeepOrMove-pw_BLJT813ICbRhe","negotiateCommute-CDY4bKmf2dq_vNgU","moveOutForRent-CFPK9nSIUov8Q36R","home-DfQNzFSqV2oIOdQx","weekly-paBQUTAzjeyK_Qzs","daily-CbuXMEWrPDyxXGdY","twoHomes-6lnOCcxYBwWMmpZ1","rail-DxBFarVJHF5JbN9P","visits-BhlB-pxFxxCz1_zo","family-G02l9nEhE48FGG2-","work-DlT-h4buckltx7LO","settle-D5ze5V-fCYKBVmQn","siblingsNeedHelp-eBPjcRIZ1dLlPV40","neighborCare-C9aqbtmcZVk6nnC1","fatherCare-C8odWMVjgDK-7vqC","bringMotherToCity-C4fkdsaztOU5ptsv","elderDay-D8uYxNsVzrGfcczS","retireClass-BXZFpUm1O70GSUSv","chooseSinging-Bb1sTI9wK7jYuJv2","retireTeach-B-Y1GP9_pkTHNZ3E","stayAfterFactory-D7a0KmVC0ERBqkp4","elderTrust-DN8JQ7ZfHl5UuFAY","careHomeRoom-B83vELWvQ1uTB9gD","latePartner-BjLcwT7JvDQz86gQ","communityWard-BRa1YQPVh1q6l5X1","sortKeepsakes-DCPXdW2R2NHk_hwL","reconnect-CxHTA4Nbhe_nip2z","reconnectAfterReply-ChHamPcPYqmNJIBz","mountain-DmYPlJpH_f0_6W8f","takeKitten-CV-4xiXz-ReoO-Zi","courseRefund-Vkp9F5qEbUYM85mI"];
    const index = Math.floor(Math.random() * covers.length);
    document.documentElement.dataset.directoryOpening = String(index);
    const link = document.createElement('link');
    if (covers[index] && 'imageSrcset' in link) {
      const cover = './scenes/' + covers[index];
      link.rel = 'preload';
      link.as = 'image';
      link.type = 'image/webp';
      link.setAttribute('fetchpriority', 'high');
      link.imageSizes = "100vw";
      link.imageSrcset = cover + '-w832-q78.webp 832w, ' + cover + '.webp 1080w';
      document.head.append(link);
    }
  }
  const script = document.createElement('script');
  const offline = location.protocol === 'file:';
  if (!offline) script.type = 'module';
  script.src = offline ? './assets/offline-BiOs_nY56t2kahT2.js' : './assets/index-BMMOLO4yvtYxDfZ9.js';
  document.head.append(script);
})();