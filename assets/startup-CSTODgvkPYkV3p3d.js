(() => {
  if (new URLSearchParams(location.search).get('view') !== 'story') {
    const covers = ["firstCampusTrip-Dl_lABX-jJG1wMCM","quitForChild-JRHEWvmaVLRIq-o0","highSchoolAfterExam-uZSWjJl9Xfybvsvh","borrowPC-CZVw67Vkyiw27I5m","firstLayoff-CJW4QPYAW4BdADGF","leaveOrSearch-Cw1V3I9h0W0GIT3j","publish-vesVcB_suZO-Y6yu","rentRoom-CAIu21F5aW2iIebQ","commuteKeepOrMove-pw_BLJT813ICbRhe","fatherCare-C8odWMVjgDK-7vqC","careHomeRoom-B83vELWvQ1uTB9gD","reconnect-CxHTA4Nbhe_nip2z","takeKitten-CV-4xiXz-ReoO-Zi"];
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
  script.src = offline ? './assets/offline-CEGe_7EU0AW9sIcl.js' : './assets/index-BewmNJln1947jS2x.js';
  document.head.append(script);
})();