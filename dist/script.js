
window.addEventListener("load", function () {
  "use strict";

  const BASE = "https://raw.githubusercontent.com/JazzyG00555/grub-scrub-ar/main/";
  const SALAD_URL = BASE + "salad%20%281%29.glb";

const RESTAURANT_LOGOS = {
  psKitchen: "https://static.wixstatic.com/media/705a3e_f84fc59012154b508d470217c567e238~mv2.png/v1/fit/w_2500%2Ch_1330%2Cal_c/705a3e_f84fc59012154b508d470217c567e238~mv2.png",

  danbo: "https://doordash-static.s3.amazonaws.com/media/restaurant/cover_square/d94dd458-30b3-45b8-81e5-45a4bf18e061.png",

  beyondSushi: "https://beyondsushi.com/wp-content/uploads/2024/08/beyond-sushi-new-logo.png",

  littleBeet: "https://a.mktgcdn.com/p/kGCIVquKE2QvdwJhk_9Wu7OyLzMLtLmvU_yqXRw0f0w/1927x1927.png",

  veganLatinKitchen: "https://media-cdn.grubhub.com/image/upload/d_search%3Abrowse-images%3Adefault.jpg/w_300%2Cq_100%2Cfl_lossy%2Cdpr_2.0%2Cc_fit%2Cf_auto%2Ch_300/dsha5dnlqokfiipf5rqn"
};


  const SOUNDS = {
    click: BASE + "683099__florianreichelt__computer-mouse-click.mp3",
    profile: BASE + "320549__debsound__pop-19.wav",
    bell: BASE + "restaurantbellisamatch.mp3",
    crunch: BASE + "crunchnotamatch.wav"
  };

  const $ = selector => document.querySelector(selector);
  const mobile = () =>
    window.matchMedia("(max-width:767px)").matches ||
    /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

  // ==========================================
  // AUDIO
  // ==========================================

  const AudioClass = window.AudioContext || window.webkitAudioContext;
  let audioContext = null;
  const audioBuffers = {};
  const audioLoading = {};

 async function unlockAudio() {
  if (!AudioClass) return;
  if (!audioContext) audioContext = new AudioClass();

  // Begin loading before awaiting audio resume.
  for (const [name, url] of Object.entries(SOUNDS)) {
    if (audioBuffers[name] || audioLoading[name]) continue;

    audioLoading[name] = fetch(url)
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return response.arrayBuffer();
      })
      .then(bytes => audioContext.decodeAudioData(bytes))
      .then(buffer => {
        audioBuffers[name] = buffer;
      })
      .catch(error => {
        console.warn(
          `Grub Scrub sound '${name}' failed:`,
          error
        );
      })
      .finally(() => {
        delete audioLoading[name];
      });
  }

  try {
    if (audioContext.state !== "running") {
      await audioContext.resume();
    }
  } catch (error) {
    console.warn("Audio permission not yet granted.");
  }
}

function playSound(name) {
  const requestedAt = Date.now();

  const playReadySound = () => {
    if (!audioContext || !audioBuffers[name]) return;

    // Do not play an old click after a long download.
    if (
      (name === "click" || name === "profile") &&
      Date.now() - requestedAt > 650
    ) return;

    try {
      const source = audioContext.createBufferSource();
      const gain = audioContext.createGain();

      source.buffer = audioBuffers[name];
      gain.gain.value = name === "click" ? 0.9 : 0.75;

      source.connect(gain);
      gain.connect(audioContext.destination);
      source.start();
    } catch (error) {
      console.warn(
        `Grub Scrub sound '${name}' could not play:`,
        error
      );
    }
  };

  if (audioBuffers[name]) {
    playReadySound();
  } else if (audioLoading[name]) {
    audioLoading[name].then(playReadySound);
  }
}

  document.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    unlockAudio();
    
    playSound(
      button.classList.contains("user-add-button") ||
      button.id === "addAllButton" ||
      (
        button.classList.contains("profile-button") &&
        state.profileMenuOpen
      )
        ? "profile"
        : "click"
    );

  }, true);

  // ==========================================
  // FOOD PROFILES
  // ==========================================

  // Default avatar for missing or broken profile photos
  const gsDefaultAvatar =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg"
           viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="49" fill="#A7A7A7"/>
        <circle cx="50" cy="49" r="18" fill="#F4F4F4"/>
        <path d="M16 94 C20 75 32 66 50 66
                 C68 66 80 75 84 94 Z"
              fill="#F4F4F4"/>
      </svg>
    `);

  function gsFixMissingAvatar(container) {
    const img = container.querySelector(
      ".profile-photo img, .profile-nav-image"
    );

    if (!img) return;

    const useFallback = () => {
      img.src = gsDefaultAvatar;
    };

    img.addEventListener("error", useFallback, {
      once: true
    });

    const source = img.getAttribute("src");

    if (
      !source ||
      source === "undefined" ||
      source === "null"
    ) {
      useFallback();
    }
  }

  const users = [
    {
      name: "Jamie",
      image: BASE + "Jamie.jpg",
      restrictions: ["Vegan"],
      filters: ["vegan"],
      minMeals: 2,
      selected: false
    },
    {
      name: "Gus",
      image: BASE + "Gus.jpg",
      restrictions: ["Nut Allergy"],
      filters: ["nutSafe"],
      minMeals: 3,
      selected: false
    },
    {
      name: "Brad",
      image: BASE + "Brad.jpg",
      restrictions: ["Gluten Free", "Seafood Allergy"],
      filters: ["glutenFree", "seafoodSafe"],
      minMeals: 1,
      selected: false
    }
  ];

  // Give built-in profiles stable IDs for editing.
  users.forEach(user => {
    user.id = `demo-${user.name.toLowerCase()}`;
  });

  // ==========================================
  // RESTAURANTS
  // ==========================================

  const restaurants = [
    {
      name: "P.S. Kitchen",
      logo: RESTAURANT_LOGOS.psKitchen,
      meals: [
        {
          name: "House Salad",
          model: SALAD_URL,
          vegan: true,
          nutSafe: true,
          glutenFree: true,
          seafoodSafe: true,
          heroAR: true,
          ingredients: [
            { name: "Lettuce", part: "lettuce" },
            { name: "Tomatoes", part: "tomato" },
            { name: "Cucumbers", part: "cucumber" }
          ]
        },
        {
          name: "Sweet Potato & Red Rice Bowl",
          model: BASE + "sweet_potato__red_rice_bowl_scaniverse_lidar.glb",
          vegan: true,
          nutSafe: true,
          glutenFree: true,
          seafoodSafe: true
        },
        {
          name: "Salmon & Brussels Sprouts",
          model: BASE + "salmon_and_brussel_sprouts.glb",
          vegan: false,
          nutSafe: true,
          glutenFree: true,
          seafoodSafe: false
        },
        {
          name: "Mac and Cheese",
          model: BASE + "mac_and_cheese_bowl.glb",
          vegan: true,
          nutSafe: false,
          glutenFree: false,
          seafoodSafe: true
        }
      ]
    },
    {
      name: "Ramen DANBO",
      logo: RESTAURANT_LOGOS.danbo,
      meals: [
        {
          name: "Pork Belly Tonkotsu Ramen",
          model: BASE + "pork_belly_tonkotsu_ramen.glb",
          vegan: false,
          nutSafe: true,
          glutenFree: false,
          seafoodSafe: true
        },
        {
          name: "Shoyu Ramen",
          model: BASE + "stylized_ramen_bowl_3d_model_rapid_assets.glb",
          vegan: false,
          nutSafe: true,
          glutenFree: false,
          seafoodSafe: true
        },
        {
          name: "Vegan Assam Fish Head",
          model: BASE + "vegan_assam__fish_head_scaniverse.glb",
          vegan: true,
          nutSafe: false,
          glutenFree: false,
          seafoodSafe: true
        },
        {
          name: "Vegan Hainanese Chicken Rice",
          model: BASE + "vegan_hainanese_chicken_rice_scaniverse.glb",
          vegan: true,
          nutSafe: false,
          glutenFree: false,
          seafoodSafe: true
        }
      ]
    }
  ];

 
  // ==========================================
  // SUPABASE RESTAURANTS
  // BEYOND SUSHI + LITTLE BEET
  // ==========================================


  

  const NEW_MEAL_MODELS = {
   
"Beyond Sushi": {
  "Mighty Mushroom": BASE + "mighty_mushroom_sushi.glb",
  "Spicy Mang": BASE + "spicy_mang_sushi.glb",
  

  "Miso Soup": BASE + "vegetable_soup.glb",


  "Steamed Edamame": BASE + "beyond_sushi_edamame_optimized.glb",
  "Sweet Tree": BASE + "sweet_tree_sushi.glb"
},

  
    "Little Beet": {
      "Autumn Salmon Caesar Bowl": BASE + "autumn_salmon_caesar_bowl.glb",
      "Steak & Brussels Bowl": BASE + "steak_brussels_bowl.glb",
      "Miso Tofu Salad": BASE + "miso_tofu_salad.glb",
      "Beet Falafel Bowl": BASE + "beet_falafel_bowl.glb",
      "Whole 30 Bowl": BASE + "whole_30_bowl.glb"
    },
  
   
    "VEGAN Latin Kitchen Beyond": {
      "Avocado Quinoa Platter": BASE + "vegan_latin_avocado_platter_optimized.glb",
      "Vegan Vegetables Tacos": BASE + "tacos_optimized.glb",
      "Vegetables Mofonguitos": BASE + "vegetables_mofonguitos.glb",
      "Tofu Vegetables Stir Fry": BASE + "vegan_latin_tofu_stir_fry_optimized.glb",
      "Vegan Chicken Quinoa Platter": BASE + "vegan_latin_chicken_quinoa_optimized.glb"
    }

  };
  


  async function loadAdditionalRestaurants() {
    const db = window.GSMealDB;

    if (!db || typeof db.getMealNames !== "function") {
      console.warn(
        "Grub Scrub: Supabase meal discovery unavailable."
      );
      return;
    }

    const loaded = await db.load();

    if (!loaded) {
      console.warn(
        "Grub Scrub: Supabase unavailable. Existing restaurants remain."
      );
      return;
    }

    const configurations = [
      {
        name: "Beyond Sushi",
        location: {
          lat: 40.7523,
          lon: -73.9890
        },
        demoVegan: true
      },
      {
        name: "Little Beet",
        location: {
          lat: 40.7614,
          lon: -73.9819
        },
        demoVegan: false
      },
      {
        name: "VEGAN Latin Kitchen Beyond",
        location: null,
        demoVegan: true
      }
    ];

    for (const config of configurations) {
      const mealNames = db.getMealNames(config.name);

      if (!mealNames.length) {
        console.warn(
          "No published Supabase meals for:",
          config.name
        );
        continue;
      }

      const databaseMeals = mealNames.map(mealName => ({
        name: mealName,
       model: NEW_MEAL_MODELS[config.name]?.[mealName] || null,


        // These are conservative prototype classifications.
        // Beyond Sushi's vegan-only demo is enabled.
        // Allergy safety is not verified.
        vegan: config.demoVegan,
        nutSafe: false,
        glutenFree: false,
        seafoodSafe: false,

        ingredients: (
          db.getIngredients(config.name, mealName) || []
        ).map(name => ({ name }))
      }));

      const existingIndex = restaurants.findIndex(
        restaurant => restaurant.name === config.name
      );

      if (existingIndex >= 0) {
        restaurants[existingIndex].meals = databaseMeals;
        analyzerRestaurantLocations[existingIndex] =
          config.location;
      } else {
        restaurants.push({
          name: config.name,
          
          logo: config.name === "Beyond Sushi"
          ? RESTAURANT_LOGOS.beyondSushi
          : config.name === "Little Beet"
            ? RESTAURANT_LOGOS.littleBeet
            : RESTAURANT_LOGOS.veganLatinKitchen,

          meals: databaseMeals,
          demoFromSupabase: true
        });

        analyzerRestaurantLocations.push(config.location);
      }
    }

    if (state.screen === "analyzer") {
      renderAnalyzerRecommendations();
    }

    if (state.screen === "recall") {
      renderRecallList();
    }

    console.info(
      "Grub Scrub: new restaurants loaded from Supabase."
    );
  }
 
  // ==========================================
  // STATE
  // ==========================================

  const state = {
    screen: "title",
    restaurant: 0,
    activeUser: 0,
    selectedScanType: null,
    scanComplete: false,
    mindARStarted: false,
    mindARStarting: false,
    profileMenuOpen: false,
    flowVersion: 0,
    menuVersion: 0,
    recallOrigin: "menu",
    menuResultFromRecall: false
  };

  // ==========================================
  // ELEMENTS
  // ==========================================

  const screens = {
    title: $("#screen-title"),
    plans: $("#screen-plans"),
    scanChoice: $("#screen-scan-choice"),
    users: $("#screen-users"),
    analyzer: $("#screen-analyzer"),
    menuScanner: $("#screen-menu-scanner"),
    menuResults: $("#screen-menu-results"),
    camera: $("#screen-camera"),
    loading: $("#screen-loading"),
    result: $("#screen-result"),
    recall: $("#screen-recall"),
    menu: $("#screen-menu"),
    dish: $("#screen-dish")
  };

  const startButton = $("#startButton");
  const lastMinuteButton = $("#lastMinuteButton");
  const pregatheringButton = $("#pregatheringButton");
  const chooseLogoScanner = $("#chooseLogoScanner");
  const chooseMenuScanner = $("#chooseMenuScanner");
  const scannerChoiceBack = $("#scannerChoiceBack");

  const userList = $("#userList");
  const addAllButton = $("#addAllButton");
  const scanButton = $("#scanButton");

  const analyzerBack = $("#analyzerBack");
  const analyzerLocation = $("#analyzerLocation");
  const analyzerRadius = $("#analyzerRadius");
  const analyzerSearchForm = $("#analyzerSearchForm");
  const analyzerFindButton = $("#analyzerFindButton");
  const analyzerLocationStatus = $("#analyzerLocationStatus");
  const analyzerGrid = $("#analyzerGrid");
  const analyzerEmpty = $("#analyzerEmpty");

  const menuScannerBack = $("#menuScannerBack");
  const menuCameraVideo = $("#menuCameraVideo");
  const menuCameraStatus = $("#menuCameraStatus");
  const captureMenuButton = $("#captureMenuButton");
  const menuCaptureCanvas = $("#menuCaptureCanvas");
  const menuARFlagLayer = $("#menuARFlagLayer");

  const menuResultsPhoto = $("#menuResultsPhoto");
  const menuResultsBack = $("#menuResultsBack");
  const menuResultsMatchLabel = $("#menuResultsMatchLabel");
  const menuResultsProgress = $("#menuResultsProgress");
  const menuResultsProgressFill = $("#menuResultsProgressFill");
  const filterFlagsButton = $("#filterFlagsButton");
  const menuFlagsMessage = $("#menuFlagsMessage");
  const retakeMenuResultsButton = $("#retakeMenuResultsButton");
  const saveMenuResultsButton = $("#saveMenuResultsButton");
  const menuSaveStatus = $("#menuSaveStatus");

  const scene = $("#arScene");
  const psTarget = $("#psTarget");
  const danboTarget = $("#danboTarget");
  const trackingStatus = $("#trackingStatus");
  const logoScannerBack = $("#logoScannerBack");
  const logoCameraPreview = $("#logoCameraPreview");

  const resultCard = $("#resultCard");
  const resultTitle = $("#resultTitle");
  const resultSubtitle = $("#resultSubtitle");
  const resultIcon = $("#resultIcon");

  const restaurantName = $("#restaurantName");
  const activeUserName = $("#activeUserName");
  const activeUserRestrictions = $("#activeUserRestrictions");
  const availabilityCount = $("#availabilityCount");
  const optionsMessage = $("#optionsMessage");
  const menuGrid = $("#menuGrid");
  const profileDisc = $("#profileDisc");
  const profileButtons = $("#profileButtons");
  const addProfileButton = $("#addProfileButton");
  const scanAgainButton = $("#scanAgainButton");

  const recallBackButton = $("#recallBackButton");
  const recallList = $("#recallList");
  const openRecallButton = $("#openRecallButton");
  const recallEmpty = $("#recallEmpty");

  const backToMenu = $("#backToMenu");
  const dishRestaurant = $("#dishRestaurant");
  const dishName = $("#dishName");
  const dishLoading = $("#dishLoading");
  const ingredientButtons = $("#ingredientButtons");
  const detailViewer = $("#saladDetailViewer");
  const hotspot = $("#ingredientHotspot");
  const hotspotLabel = $("#hotspotLabel");

  // ==========================================
  // NAVIGATION
  // ==========================================

  let menuCameraStream = null;
  let menuCameraRequest = 0;
  let menuPhotoCaptured = false;
  let capturedMenuPhoto = "";
  let lastRecognizedMenuText = "";
  let lastDetectedMenuWarnings = [];
  let menuOCRGeneration = 0;
  let menuOCRWorkerPromise = null;

  function showDishStatus(message) {
    dishLoading.textContent = message;
    dishLoading.hidden = !message;
  }

  function showScreen(name) {

  // ONE-SCREEN RESTAURANT DISCOVERY
  // Keep old navigation links pointing to the new screen.
  if (name === "scanChoice") name = "plans";


  if (name === "plans" && !screens.plans.dataset.discoveryReady) {
    const page = screens.plans.querySelector(".wireframe-choice-page");

    page.innerHTML = `
      <h2>Discover Your Next Meal</h2>

      <div class="gs-discovery-options">
        <div class="gs-discovery-choice">
          <button id="gsDiscoverLogo" class="gs-discovery-button" type="button">
            <i class="ph ph-camera" aria-hidden="true"></i>
            <span>SCAN LOGO</span>
            <i class="ph ph-caret-right" aria-hidden="true"></i>
          </button>
          <p class="gs-discovery-description">Scan a restaurant’s logo to see what looks good!</p>
        </div>

        <div class="gs-discovery-choice">
          <button id="gsDiscoverMenu" class="gs-discovery-button" type="button">
            <i class="ph ph-list-bullets" aria-hidden="true"></i>
            <span>SCAN MENU</span>
            <i class="ph ph-caret-right" aria-hidden="true"></i>
          </button>
          <p class="gs-discovery-description">Scan a menu to see who can eat what!</p>
        </div>

        <div class="gs-discovery-choice">
          <button id="gsDiscoverArea" class="gs-discovery-button" type="button">
            <i class="ph ph-map-pin" aria-hidden="true"></i>
            <span>SEARCH AREA</span>
            <i class="ph ph-caret-right" aria-hidden="true"></i>
          </button>
          <p class="gs-discovery-description">Let’s search and see what’s around!</p>
        </div>
      </div>
    `;


    // Discovery carousel: arrow-button navigation
    const discoveryRail =
      page.querySelector(".gs-discovery-options");

    const discoveryFrame = document.createElement("div");
    discoveryFrame.className = "gs-discovery-carousel-frame";

    discoveryRail.before(discoveryFrame);
    discoveryFrame.appendChild(discoveryRail);

    const discoverySlides = [
      ...discoveryRail.querySelectorAll(".gs-discovery-choice")
    ];

    // Short descriptions that remain on one line
    const shortDescriptions = [
      "Scan a logo to explore meals",
      "See who can eat what",
      "Discover restaurants nearby"
    ];

    discoverySlides.forEach((slide, index) => {
      slide.querySelector(".gs-discovery-description")
        .textContent = shortDescriptions[index];
    });

    function makeCarouselArrow(direction, label) {
      const arrow = document.createElement("button");
      arrow.type = "button";
      arrow.className =
        "gs-carousel-arrow gs-carousel-" + direction;
      arrow.setAttribute("aria-label", label);
      arrow.innerHTML = direction === "prev"
        ? '<i class="ph ph-caret-left" aria-hidden="true"></i>'
        : '<i class="ph ph-caret-right" aria-hidden="true"></i>';
      return arrow;
    }

    const previousArrow = makeCarouselArrow(
      "prev", "Previous discovery option"
    );
    const nextArrow = makeCarouselArrow(
      "next", "Next discovery option"
    );

    discoveryFrame.prepend(previousArrow);
    discoveryFrame.appendChild(nextArrow);

    let discoveryIndex = 0;

    function showDiscoverySlide(index) {
      discoveryIndex = Math.max(
        0,
        Math.min(discoverySlides.length - 1, index)
      );

      discoveryRail.scrollTo({
        left: discoveryIndex * discoveryRail.clientWidth,
        behavior: "smooth"
      });

      previousArrow.disabled = discoveryIndex === 0;
      nextArrow.disabled =
        discoveryIndex === discoverySlides.length - 1;
    }

    previousArrow.addEventListener("click", () => {
      showDiscoverySlide(discoveryIndex - 1);
    });

    nextArrow.addEventListener("click", () => {
      showDiscoverySlide(discoveryIndex + 1);
    });

    showDiscoverySlide(0);


    function selectDiscoveryFlow(type) {
      state.selectedScanType = type;
      state.activeUser = 0;
      renderUsers();
      showScreen("users");
    }

    page.querySelector("#gsDiscoverLogo")
      .addEventListener("click", () => selectDiscoveryFlow("logo"));

    page.querySelector("#gsDiscoverMenu")
      .addEventListener("click", () => selectDiscoveryFlow("menu"));

    page.querySelector("#gsDiscoverArea")
      .addEventListener("click", () => selectDiscoveryFlow("analyzer"));

    screens.plans.dataset.discoveryReady = "true";
  }

  // Move the existing search button to the left of the search bar.
  // Keep the same form, search function and distance dropdown.
  if (
    name === "analyzer" &&
    analyzerSearchForm.firstElementChild !== analyzerFindButton
  ) {
    analyzerSearchForm.prepend(analyzerFindButton);
  }


    if (!screens[name]) {
      console.error("Missing screen:", name);
      return;
    }

    Object.values(screens).forEach(screen => {
      if (screen) screen.classList.remove("active");
    });

    screens[name].classList.add("active");
    state.screen = name;

    document.body.classList.toggle(
      "logo-scanner-active",
      name === "camera"
    );

    if (name !== "menu") {
      state.profileMenuOpen = false;
      state.menuVersion++;
    }

    if (name !== "dish") showDishStatus("");
    if (name !== "menuScanner") stopMenuCamera();
    if (name !== "camera") releaseLogoPreview();
  }

  // ==========================================
  // COMPATIBILITY
  // ==========================================

  function selectedUsers() {
    return users.filter(user => user.selected);
  }

  function activeUser() {
    const list = selectedUsers();
    if (!list.length) return null;
    if (state.activeUser >= list.length) state.activeUser = 0;
    return list[state.activeUser];
  }

  function fits(meal, user) {
    if (user.requiresVerification) {
      return false;
    }

    return user.filters.every(
      filter => meal[filter] === true
    );
  }

  function available(restaurant, user) {
    return restaurant.meals.filter(meal => fits(meal, user));
  }

  function groupMatch(restaurant) {
    const list = selectedUsers();
    return list.length > 0 &&
      list.every(user =>
        available(restaurant, user).length >= user.minMeals
      );
  }

  function groupCompatibility(restaurant) {
    const list = selectedUsers();
    if (!list.length) return 0;

    return Math.round(
      100 * list.filter(user =>
        available(restaurant, user).length >= user.minMeals
      ).length / list.length
    );
  }

  // ==========================================
  // START FLOW
  // ==========================================
  
startButton.addEventListener("click", () => {
  state.selectedScanType = "logo";
  state.activeUser = 0;
  renderUsers();
  showScreen("users");
});

 
lastMinuteButton.addEventListener("click", () => {
  state.selectedScanType = "logo";
  state.activeUser = 0;
  renderUsers();
  showScreen("users");
});


  pregatheringButton.addEventListener("click", () => {
    state.selectedScanType = "analyzer";
    state.activeUser = 0;
    renderUsers();
    showScreen("users");
  });

  chooseLogoScanner.addEventListener("click", () => {
    state.selectedScanType = "logo";
    state.activeUser = 0;
    renderUsers();
    showScreen("users");
  });

  chooseMenuScanner.addEventListener("click", () => {
    state.selectedScanType = "menu";
    state.activeUser = 0;
    renderUsers();
    showScreen("users");
  });

  scannerChoiceBack.addEventListener("click", () =>
    showScreen("plans")
  );
  function updateProfileSelectionUI() {
    users.forEach((user, index) => {
      const button = userList.children[index]
        ?.querySelector(".user-add-button");
  
      if (!button) return;
  
      button.classList.toggle("selected", user.selected);
  
      button.innerHTML = user.selected
        ? '<i class="ph ph-check"></i>'
        : '<i class="ph ph-plus"></i>';
    });
  
    scanButton.disabled = selectedUsers().length === 0;
  
    addAllButton.textContent =
      users.every(user => user.selected)
        ? "UNSELECT ALL"
        : "SELECT ALL";
  }

  function renderUsers() {
    userList.replaceChildren();

    users.forEach((user, index) => {
      const card = document.createElement("div");
      card.className = "user-card";

card.dataset.profileId = user.id;


      const left = document.createElement("div");
      left.className = "user-left";

      left.innerHTML = `
        <div class="profile-photo">
          <img src="${user.image}" alt="${user.name}">
        </div>
        <div class="user-text">
          <div class="user-name">${user.name}</div>
          <div class="user-restrictions">
            ${user.restrictions.map(text =>
              `<span>${text}</span>`
            ).join('<span class="restriction-dot"></span>')}
          </div>
        </div>
      `;
      gsFixMissingAvatar(left);
      

      const button = document.createElement("button");
      button.type = "button";
      button.className =
        "user-add-button" + (user.selected ? " selected" : "");

      button.innerHTML = user.selected
        ? '<i class="ph ph-check"></i>'
        : '<i class="ph ph-plus"></i>';

      button.addEventListener("click", () => {
        users[index].selected = !users[index].selected;
        state.activeUser = 0;
        updateProfileSelectionUI();
      });

      card.append(left, button);
      userList.appendChild(card);
    });

    scanButton.disabled = selectedUsers().length === 0;
    
scanButton.textContent = "LET'S DISCOVER A RESTAURANT!";


    addAllButton.textContent =
      users.every(user => user.selected)
        ? "UNSELECT ALL"
        : "SELECT ALL";
  }

  addAllButton.addEventListener("click", () => {
    const allSelected = users.every(user => user.selected);
    users.forEach(user => user.selected = !allSelected);
    state.activeUser = 0;
    updateProfileSelectionUI();
  });

  scanButton.addEventListener("click", async () => {
    if (!selectedUsers().length) return;

    if (state.selectedScanType === "analyzer") {
      showScreen("analyzer");
      renderAnalyzerRecommendations();
      return;
    }

    if (state.selectedScanType === "menu") {
      showScreen("menuScanner");
      await startMenuCamera();
      return;
    }

    if (state.selectedScanType === "logo") {
      state.activeUser = 0;
      state.scanComplete = false;
      state.flowVersion++;
      trackingStatus.textContent = "Starting logo camera...";
      showScreen("camera");
      await startAR();
      return;
    }

    showScreen("scanChoice");
  });

  // ==========================================
  // MENU ANALYZER
  // ==========================================

  const analyzerRestaurantLocations = [
    { lat: 40.76078, lon: -73.98655 },
    { lat: 40.7310, lon: -74.0030 }
  ];

  let analyzerSearchCenter = null;
  let analyzerSearchLabel = "";
  let analyzerSearchRequest = 0;

  function analyzerDistanceMiles(lat1, lon1, lat2, lon2) {
    const rad = degrees => degrees * Math.PI / 180;
    const a =
      Math.sin(rad(lat2 - lat1) / 2) ** 2 +
      Math.cos(rad(lat1)) * Math.cos(rad(lat2)) *
      Math.sin(rad(lon2 - lon1) / 2) ** 2;
    return 2 * 3958.8 * Math.asin(Math.min(1, Math.sqrt(a)));
  }


  
function createRestaurantLogoCard(restaurant) {
  const picture = document.createElement("div");
  picture.className = "analyzer-card-image";

  const fallbackDomains = {
    "Beyond Sushi": "beyondsushi.com",
    "Little Beet": "thelittlebeet.com"
  };

  const domain = fallbackDomains[restaurant.name];

  const sources = [
    restaurant.logo,
    domain
      ? `https://www.google.com/s2/favicons?domain=${domain}&sz=256`
      : null
  ].filter(Boolean);

  const logo = document.createElement("img");
  logo.alt = restaurant.name + " logo";
  logo.className = "analyzer-restaurant-logo";
  logo.loading = "lazy";

  let sourceIndex = 0;

  function tryNextSource() {
    if (sourceIndex < sources.length) {
      logo.src = sources[sourceIndex++];
      return;
    }

    const fallback = document.createElement("span");
    fallback.textContent = restaurant.name;

    Object.assign(fallback.style, {
      display: "block",
      width: "100%",
      textAlign: "center",
      fontWeight: "800",
      fontSize: "clamp(16px, 4vw, 25px)",
      lineHeight: "1.2",
      overflowWrap: "break-word"
    });

    picture.replaceChildren(fallback);
  }

  logo.onerror = tryNextSource;
  picture.appendChild(logo);
  tryNextSource();

  return picture;
}



  function renderAnalyzerRecommendations() {
    const radius = Number(analyzerRadius.value);
    analyzerGrid.replaceChildren();

    let matches = restaurants.map((restaurant, index) => {
      const position = analyzerRestaurantLocations[index];
      return {
        restaurant,
        index,
        distance: analyzerSearchCenter && position
          ? analyzerDistanceMiles(
              analyzerSearchCenter.lat,
              analyzerSearchCenter.lon,
              position.lat,
              position.lon
            )
          : null
      };
    });

    if (analyzerSearchCenter) {
      matches = matches
        .filter(item =>
          item.distance !== null && item.distance <= radius
        )
        .sort((a, b) => a.distance - b.distance);
    }

    analyzerEmpty.hidden = matches.length > 0;
    analyzerEmpty.textContent =
      "No demo restaurants found within this radius.";

    matches.forEach(item => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "analyzer-card";
      card.dataset.distance = String(
        item.distance ?? Number.MAX_SAFE_INTEGER
      );
      const details = document.createElement("div");
      details.className = "analyzer-card-details";

      const name = document.createElement("p");
      name.className = "analyzer-card-name";
      name.textContent = item.restaurant.name;
      details.appendChild(name);

      if (item.distance !== null) {
        const distance = document.createElement("span");
        distance.className = "analyzer-card-distance";
        distance.textContent =
          `About ${item.distance.toFixed(1)} miles away`;
        details.appendChild(distance);
      }

      card.append(
        createRestaurantLogoCard(item.restaurant),
        details
      );

      card.addEventListener("click", () => {
        state.restaurant = item.index;
        state.activeUser = 0;
        saveRestaurantToRecall(item.index);
        showCompatibilitySequence();
      });

      analyzerGrid.appendChild(card);
    });
  }

  
  // ==========================================
  // PREGATHERING: LANDMARK + ADDRESS SEARCH
  // ==========================================

  async function searchAnalyzerLocation() {
    const location = analyzerLocation.value.trim();
    const request = ++analyzerSearchRequest;

    if (!location) {
      analyzerSearchCenter = null;
      analyzerLocationStatus.textContent =
        "Enter a landmark, venue, address, city, or ZIP code.";
      renderAnalyzerRecommendations();
      return;
    }

    analyzerFindButton.disabled = true;
    analyzerLocationStatus.textContent =
      "Finding " + location + "...";

    try {
      const url = new URL(
        "https://photon.komoot.io/api/"
      );

      url.searchParams.set("q", location);
      url.searchParams.set("limit", "10");
      url.searchParams.set("lang", "en");

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Location search failed");
      }

      const data = await response.json();

      if (request !== analyzerSearchRequest) return;

      const results = (data.features || []).filter(
        feature => {
          const coordinates =
            feature.geometry?.coordinates;

          return (
            Array.isArray(coordinates) &&
            coordinates.length >= 2 &&
            coordinates.every(Number.isFinite)
          );
        }
      );

      if (!results.length) {
        analyzerSearchCenter = null;
        analyzerLocationStatus.textContent =
          "Location not found. Try adding the city and state.";
        renderAnalyzerRecommendations();
        return;
      }

      // Prioritize exact and close place-name matches.
      const normalize = value =>
        String(value || "")
          .toLowerCase()
          .replace(/[^\p{L}\p{N} ]/gu, " ")
          .replace(/\s+/g, " ")
          .trim();

      const query = normalize(location);

      const ranked = results.map(feature => {
        const p = feature.properties || {};

        const name = normalize(p.name);
        const fullAddress = normalize([
          p.name,
          p.street,
          p.housenumber,
          p.city,
          p.state,
          p.country
        ].filter(Boolean).join(" "));

        let score = 0;

        if (name === query) {
          score += 100;
        } else if (
          name &&
          (query.includes(name) || name.includes(query))
        ) {
          score += 60;
        }

        if (fullAddress.includes(query)) {
          score += 40;
        }

        return { feature, score };
      });

      ranked.sort((a, b) => b.score - a.score);

      const best = ranked[0].feature;
      const [lon, lat] = best.geometry.coordinates;
      const p = best.properties || {};

      analyzerSearchCenter = {
        lat: Number(lat),
        lon: Number(lon)
      };

      analyzerSearchLabel = [
        p.name,
        p.street,
        p.housenumber,
        p.city || p.locality,
        p.state,
        p.country
      ]
        .filter(Boolean)
        .filter((item, index, array) =>
          array.indexOf(item) === index
        )
        .join(", ");

      analyzerLocationStatus.textContent =
        "Showing Grub Scrub restaurants within " +
        analyzerRadius.value +
        " miles of " +
        analyzerSearchLabel +
        ". Distances are straight-line estimates.";

        renderAnalyzerRecommendations();

    } catch (error) {
      if (request !== analyzerSearchRequest) return;

      console.error("Landmark search:", error);

      analyzerSearchCenter = null;

      analyzerLocationStatus.textContent =
        "Location search unavailable. Please try again.";

      renderAnalyzerRecommendations();

    } finally {
      if (request === analyzerSearchRequest) {
        analyzerFindButton.disabled = false;
      }
    }
  }


  analyzerSearchForm.addEventListener("submit", event => {
    event.preventDefault();
    searchAnalyzerLocation();
  });

  analyzerLocation.addEventListener("input", () => {
    analyzerSearchRequest++;
    analyzerSearchCenter = null;
    analyzerFindButton.disabled = false;
    analyzerLocationStatus.textContent =
      "Tap the search icon to find restaurants.";
    renderAnalyzerRecommendations();
  });

  analyzerBack.addEventListener("click", () => {
    renderUsers();
    showScreen("users");
  });


  // ==========================================
  // PHONE LOCATION - ORIGINAL SEARCH PRESERVED
  // ==========================================

  
  // Move the search instructions beneath the page title.
  const gsAnalyzerHeader = screens.analyzer.querySelector(
    ".analyzer-header"
  );

  const gsAnalyzerTagline = document.createElement("p");

  gsAnalyzerTagline.textContent =
    analyzerLocationStatus.textContent.trim() ||
    "Enter a location and tap the search icon.";

  gsAnalyzerHeader.querySelector("h1").after(gsAnalyzerTagline);

  // Keep this area available for live search messages.
  analyzerLocationStatus.textContent = "";

  Object.assign(gsAnalyzerHeader.style, {
    flexDirection: "column",
    gap: "6px",
    paddingLeft: "60px",
    paddingRight: "60px"
  });

  Object.assign(gsAnalyzerTagline.style, {
    margin: "0",
    fontSize: "12px",
    lineHeight: "1.4",
    color: "#591536",
    textAlign: "center"
  });

  // Move the current-location button to the top-right.
  const gsUseMyLocation = document.createElement("button");

  gsUseMyLocation.type = "button";
  gsUseMyLocation.id = "gsUseMyLocation";
  gsUseMyLocation.innerHTML =
    '<i class="ph ph-navigation-arrow" aria-hidden="true"></i>';

  gsUseMyLocation.setAttribute(
    "aria-label",
    "Use my current location"
  );

  gsUseMyLocation.title = "Use my current location";

  gsAnalyzerHeader.appendChild(gsUseMyLocation);

  Object.assign(gsUseMyLocation.style, {
    position: "absolute",
    top: "calc(24px + env(safe-area-inset-top))",
    right: "18px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "44px",
    height: "44px",
    minHeight: "44px",
    margin: "0",
    padding: "0",
    border: "2px solid #591536",
    borderRadius: "50%",
    background: "#fff",
    color: "#591536",
    boxShadow: "0 4px 10px rgba(0,0,0,.1)",
    zIndex: "5"
  });

  // Top-right location button: pin icon only.
  gsUseMyLocation.innerHTML =
    '<i class="ph ph-map-pin" aria-hidden="true"></i>';

  // Keep the button in the top-right on mobile.
  const gsPinStyle = {
    position: "absolute",
    top: "calc(20px + env(safe-area-inset-top))",
    right: "16px",
    bottom: "auto",
    left: "auto",
    width: "44px",
    minWidth: "44px",
    height: "44px",
    minHeight: "44px",
    margin: "0",
    padding: "0",
    borderRadius: "50%"
  };

  Object.entries(gsPinStyle).forEach(([property, value]) => {
    gsUseMyLocation.style.setProperty(
      property.replace(/[A-Z]/g, letter => "-" + letter.toLowerCase()),
      value,
      "important"
    );
  });


// 2. Restore the tagline's original gray color.
gsAnalyzerTagline.style.color = "#777";

// 3. Hide the text beneath the search bar.
analyzerLocationStatus.style.display = "none";

  gsUseMyLocation.addEventListener("click", () => {
    if (!navigator.geolocation) {
      analyzerLocationStatus.textContent =
        "Location not supported. Search by address instead.";
      return;
    }

    gsUseMyLocation.disabled = true;
    analyzerLocationStatus.textContent =
      "Finding your location...";

    navigator.geolocation.getCurrentPosition(
      position => {
        ++analyzerSearchRequest;

        analyzerSearchCenter = {
          lat: position.coords.latitude,
          lon: position.coords.longitude
        };

        analyzerSearchLabel = "your current location";
        analyzerLocation.value = "";
        gsUseMyLocation.disabled = false;

        analyzerLocationStatus.textContent =
          `Showing demo restaurants within ${analyzerRadius.value} miles of your location.`;

        renderAnalyzerRecommendations();
      },

      error => {
        gsUseMyLocation.disabled = false;

        analyzerLocationStatus.textContent =
          error.code === 1
            ? "Location permission denied. Search by address instead."
            : "Could not find your location. Try searching by address.";
      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000
      }
    );
  });

  // Update restaurant results when the radius changes.
  analyzerRadius.addEventListener("change", () => {
    if (analyzerSearchCenter) {
      analyzerLocationStatus.textContent =
        `Showing demo restaurants within ${analyzerRadius.value} miles of ${analyzerSearchLabel}.`;
    }

    renderAnalyzerRecommendations();
  });

  

  // ==========================================
  // RESULTS FLOW
  // ==========================================

  function showCompatibilitySequence() {
    const version = ++state.flowVersion;
  
    // Keep the original loading screen.
    showScreen("loading");
  
    setTimeout(() => {
      if (
        version !== state.flowVersion ||
        state.screen !== "loading"
      ) return;
  
      // Keep the original match text and sounds.
      renderResult();
  
      // Add popup styling once.
      if (!document.getElementById("gs-match-popup-style")) {
        const popupStyle = document.createElement("style");
        popupStyle.id = "gs-match-popup-style";
  
        popupStyle.textContent = `
          #screen-result.gs-match-popup.active {
            position: fixed !important;
            inset: 0 !important;
            z-index: 50000 !important;
            display: flex !important;
            justify-content: center !important;
            align-items: center !important;
            width: 100vw !important;
            height: 100dvh !important;
            padding: 20px !important;
            box-sizing: border-box !important;
            background: rgba(38,15,28,.65) !important;
            backdrop-filter: blur(3px);
            -webkit-backdrop-filter: blur(3px);
          }
  
          #screen-result.gs-match-popup .result-card {
            position: relative !important;
            width: min(100%, 360px) !important;
            max-height: calc(100dvh - 40px) !important;
            overflow-y: auto !important;
            border-radius: 22px !important;
            padding: 62px 22px 30px !important;
            background: #d2dc65 !important;
            color: #281721 !important;
            text-align: center !important;
            box-shadow: 0 12px 36px rgba(0,0,0,.3) !important;
          }
  
          #screen-result.gs-match-popup.no-match .result-card {
            background: #df726d !important;
          }
  
          #screen-result.gs-match-popup .gs-result-close {
            position: absolute !important;
            top: 12px !important;
            right: 12px !important;
            width: 44px !important;
            height: 44px !important;
            border: 2px solid #591536 !important;
            border-radius: 50% !important;
            background: white !important;
            color: #591536 !important;
            display: grid !important;
            place-items: center !important;
            font-size: 22px !important;
            cursor: pointer !important;
          }
  
          #screen-result.gs-match-popup .gs-safety-note {
            position: static !important;
            margin: 16px auto 0 !important;
            max-width: 100% !important;
          }
  
          #screen-result.gs-match-popup > .gs-global-back {
            display: none !important;
          }

          /* MATCH POPUP: FINAL STYLING */

/* Dark burgundy border */
#screen-result.gs-match-popup .result-card {
  border: 3px solid #591536 !important;
  box-sizing: border-box !important;
}

/* Smaller, bold percentage and MATCH on one line */
#screen-result.gs-match-popup .result-title {
  font-size: clamp(25px, 7vw, 42px) !important;
  font-weight: 900 !important;
  letter-spacing: -0.025em !important;
  line-height: 1.1 !important;
  white-space: nowrap !important;
  margin: 16px auto !important;
}

/* Regular-weight tagline */
#screen-result.gs-match-popup .result-subtitle {
  font-size: clamp(14px, 3.8vw, 17px) !important;
  font-weight: 400 !important;
  line-height: 1.45 !important;
  letter-spacing: normal !important;
  margin: 18px auto 0 !important;
  max-width: 280px !important;
}

/* Plain X, no circle or white background */
#screen-result.gs-match-popup .gs-result-close {
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  color: #281721 !important;
}

#screen-result.gs-match-popup .gs-result-close i {
  font-size: 26px !important;
  color: #281721 !important;
}

/* Visible keyboard focus, without a permanent border */
#screen-result.gs-match-popup .gs-result-close:focus-visible {
  outline: 2px solid #591536 !important;
  outline-offset: 2px !important;
}
   
/* COMPACT, CENTERED MATCH POPUP */
#screen-result.gs-match-popup .result-card {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  justify-content: center !important;
  height: auto !important;
  min-height: 0 !important;
 padding: 41px 18px !important;
  gap: 14px !important;
}

#screen-result.gs-match-popup .result-icon {
  position: static !important;
  display: block !important;
  transform: none !important;
  margin: 0 auto !important;
  line-height: 1 !important;
}

#screen-result.gs-match-popup .result-title,
#screen-result.gs-match-popup .result-subtitle {
  position: static !important;
  transform: none !important;
  margin: 0 auto !important;
  text-align: center !important;
}

#screen-result.gs-match-popup .result-subtitle {
  width: 100% !important;
  max-width: 100% !important;
  font-size: clamp(13px, 3.5vw, 17px) !important;
  line-height: 1.3 !important;
}
     `;
  
        document.head.appendChild(popupStyle);
      }
  
      // Create the close button once.
      let close = resultCard.querySelector(".gs-result-close");
  
      if (!close) {
        close = document.createElement("button");
        close.type = "button";
        close.className = "gs-result-close";
        close.setAttribute("aria-label", "Close match popup");
  
        close.innerHTML =
          '<i class="ph ph-x" aria-hidden="true"></i>';
  
        close.addEventListener("click", () => {
          screens.result.classList.remove(
            "active",
            "gs-match-popup"
          );
        });
  
        resultCard.prepend(close);
      }
  
      // Show the restaurant menu behind the popup.
      showScreen("menu");
      renderMenu();
  
      screens.result.classList.add(
        "active",
        "gs-match-popup"
      );
  
      screens.result.setAttribute("role", "dialog");
      screens.result.setAttribute("aria-modal", "true");
      screens.result.setAttribute(
        "aria-labelledby",
        "resultTitle"
      );
      
      close.focus();
  
    }, 850);
  }
  function renderResult() {
    const restaurant = restaurants[state.restaurant];
    const percentage = groupCompatibility(restaurant);
    const matched = groupMatch(restaurant);

    resultTitle.textContent = `${percentage}% MATCH`;
    resultSubtitle.textContent = matched
      ? "Everyone meets their minimum meal requirement!"
      : "Not everyone has enough meal options here.";

    screens.result.classList.toggle("no-match", !matched);
    resultCard.classList.toggle("bad-match", !matched);
    resultIcon.className =
      "ph result-icon " +
      (matched ? "ph-check-circle" : "ph-x-circle");

    playSound(matched ? "bell" : "crunch");
  }

  // ==========================================
  // WORKING LOGO CAMERA
  // ==========================================

  let logoPreviewRequest = 0;

  function releaseLogoPreview() {
    logoPreviewRequest++;
    logoCameraPreview.pause();
    logoCameraPreview.srcObject = null;
  }

  async function waitForScene() {
    if (scene.hasLoaded) return;
    await new Promise(resolve => {
      scene.addEventListener("loaded", resolve, { once: true });
    });
  }

  async function attachLogoPreview() {
    const request = ++logoPreviewRequest;
    const system = scene.systems["mindar-image-system"];

    for (let attempt = 0; attempt < 30; attempt++) {
      if (
        request !== logoPreviewRequest ||
        state.screen !== "camera"
      ) return false;

      const systemVideo =
        system && system.video instanceof HTMLVideoElement
          ? system.video
          : null;

      const candidates = [
        systemVideo,
        ...document.querySelectorAll("video")
      ].filter(video =>
        video &&
        video !== menuCameraVideo &&
        video !== logoCameraPreview
      );

      const source = candidates.find(video =>
        video.srcObject instanceof MediaStream &&
        video.srcObject.getVideoTracks().some(track =>
          track.readyState === "live"
        )
      );

      if (source?.srcObject) {
        logoCameraPreview.srcObject = source.srcObject;

        try {
          await logoCameraPreview.play();
          if (request !== logoPreviewRequest) return false;
          return true;
        } catch (error) {
          console.warn("Logo preview play:", error);
        }
      }

      await new Promise(resolve => setTimeout(resolve, 200));
    }

    if (
      request === logoPreviewRequest &&
      state.screen === "camera"
    ) {
      trackingStatus.textContent =
        "Camera preview unavailable. Check Safari camera permissions.";
    }

    return false;
  }

  async function stopAR() {
    releaseLogoPreview();

    try {
      await waitForScene();
      const system = scene.systems["mindar-image-system"];
      if (system && state.mindARStarted) {
        await system.stop();
      }
    } catch (error) {
      console.warn("Logo camera stop:", error);
    } finally {
      state.mindARStarted = false;
      state.mindARStarting = false;
    }
  }

  async function startAR() {
    if (state.mindARStarting) return;

    if (state.mindARStarted) {
      await attachLogoPreview();
      return;
    }

    state.mindARStarting = true;

    try {
      await waitForScene();
      if (state.screen !== "camera") return;

      const system = scene.systems["mindar-image-system"];

      if (!system) {
        trackingStatus.textContent =
          "Logo scanner could not initialize.";
        return;
      }

      trackingStatus.textContent = "Starting camera...";
      await system.start();

      if (state.screen !== "camera") {
        try { await system.stop(); } catch (error) {}
        return;
      }

      state.mindARStarted = true;
      const previewReady = await attachLogoPreview();

      if (
        state.screen === "camera" &&
        !state.scanComplete &&
        previewReady
      ) {
        trackingStatus.textContent = "Looking for logo...";
      }
    } catch (error) {
      console.error("Logo scanner:", error);
      if (state.screen === "camera") {
        trackingStatus.textContent =
          "Logo camera could not start. Check permissions.";
      }
    } finally {
      state.mindARStarting = false;
    }
  }

  async function restartAR() {
    await stopAR();
    if (state.screen === "camera") await startAR();
  }

  logoScannerBack.addEventListener("click", async () => {
    state.flowVersion++;
    state.scanComplete = false;
    renderUsers();
    showScreen("users");
    await stopAR();
  });

  function restaurantDetected(index) {
    if (state.scanComplete || state.screen !== "camera") return;

    state.restaurant = index;
    state.scanComplete = true;
    saveRestaurantToRecall(index);
    trackingStatus.textContent = "Logo found";

    const version = ++state.flowVersion;

    setTimeout(async () => {
      if (version !== state.flowVersion) return;
      showCompatibilitySequence();
      await stopAR();
    }, 250);
  }

  psTarget.addEventListener("targetFound", () => {
    if (state.screen === "camera") restaurantDetected(0);
  });

  danboTarget.addEventListener("targetFound", () => {
    if (state.screen === "camera") restaurantDetected(1);
  });


  // NEW RESTAURANT LOGO TARGETS

  
const additionalLogoTargets = [
  ["beyondSushiTarget", "Beyond Sushi"],
  ["littleBeetTarget", "Little Beet"],
  ["veganLatinTarget", "VEGAN Latin Kitchen Beyond"],
  ["ilPazzescoTarget", "Il Pazzesco"],
  ["jacksonHoleTarget", "Jackson Hole Diner"],
  ["juniorsTarget", "Junior's Restaurant & Bakery"],
  ["oraleTarget", "Órale Mexican Kitchen"],
  ["deninosTarget", "Denino's Pizzeria & Tavern"]
];


  additionalLogoTargets.forEach(([targetId, name]) => {
    const target = document.getElementById(targetId);

    if (!target) return;

    target.addEventListener("targetFound", () => {
      if (state.screen !== "camera") return;

      const index = restaurants.findIndex(
        restaurant => restaurant.name === name
      );

      if (index === -1) {
        trackingStatus.textContent =
          name + " menu data is not available yet.";
        return;
      }

      restaurantDetected(index);
    });
  });


  // ==========================================
  // MENU SCANNER
  // ==========================================

  // ==========================================
  // WORLDWIDE RESTAURANT DISCOVERY
  // ==========================================

  const gsOriginalRecommendations = renderAnalyzerRecommendations;

let gsWorldKey = "";
let gsWorldPlaces = [];
let gsWorldPage = 0;
const gsWorldPageSize = 4;
let gsWorldState = "idle";
  let gsWorldRequest = 0;
  let gsWorldController = null;


  function gsDrawWorldwideResults() {
    gsOriginalRecommendations();
  
    const demoCards = Array.from(
      analyzerGrid.querySelectorAll(".analyzer-card")
    );
  
    if (
      gsWorldState === "loading" &&
      demoCards.length === 0
    ) {
      analyzerEmpty.hidden = false;
      analyzerEmpty.textContent =
        "Finding nearby restaurants worldwide...";
      return;
    }
  
    // Keep existing Grub Scrub restaurants.
    const allCards = demoCards.map(card => {
      const distance = Number(card.dataset.distance);
  
      return {
        card,
        distance: Number.isFinite(distance)
          ? distance
          : Number.MAX_SAFE_INTEGER
      };
    });
  
    // Add worldwide restaurant results.
    if (analyzerSearchCenter && gsWorldState !== "loading") {      gsWorldPlaces.forEach(place => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "analyzer-card";
        card.dataset.distance = String(place.distance);
  
        card.setAttribute(
          "aria-label",
          "View " + place.name + " on OpenStreetMap"
        );
  
        const picture = document.createElement("div");
        picture.className = "analyzer-card-image";
  
        picture.style.cssText =
          "display:grid;place-items:center;font-size:34px;" +
          "color:#591536;background:#fff0f6";
  
        picture.innerHTML =
          '<i class="ph ph-fork-knife" aria-hidden="true"></i>';
  
        const details = document.createElement("div");
        details.className = "analyzer-card-details";
  
        const title = document.createElement("p");
        title.className = "analyzer-card-name";
        title.textContent = place.name;
  
        const subtitle = document.createElement("span");
  
        subtitle.style.cssText =
          "font-size:12px;color:#666;line-height:1.45";
  
        subtitle.textContent =
          (place.cuisine ? place.cuisine + " · " : "") +
          place.distance.toFixed(1) +
          " mi away · Menu not verified";
  
        details.append(title, subtitle);
        card.append(picture, details);
  
        card.addEventListener("click", () => {
          window.open(
            "https://www.openstreetmap.org/" +
              place.type + "/" + place.id,
            "_blank",
            "noopener,noreferrer"
          );
        });
  
        allCards.push({
          card,
          distance: place.distance
        });
      });
    }
  
    // Sort every result by closest distance.
    allCards.sort(
      (a, b) => a.distance - b.distance
    );
  
    analyzerGrid.replaceChildren();
  
    if (!allCards.length) {
      analyzerEmpty.hidden = false;
      analyzerEmpty.textContent =
        gsWorldState === "error"
          ? "Worldwide restaurant lookup is temporarily unavailable. Try again later."
          : "No mapped restaurants found here. Try a wider search radius.";
      return;
    }
  
    analyzerEmpty.hidden = true;
  
    // Calculate pagination.
    const totalPages = Math.ceil(
      allCards.length / gsWorldPageSize
    );
  
    gsWorldPage = Math.max(
      0,
      Math.min(gsWorldPage, totalPages - 1)
    );
  
    const startIndex =
      gsWorldPage * gsWorldPageSize;
  
    const endIndex = Math.min(
      startIndex + gsWorldPageSize,
      allCards.length
    );
  
    // Display only four restaurant cards.
    allCards
      .slice(startIndex, endIndex)
      .forEach(item => {
        analyzerGrid.appendChild(item.card);
      });
  
    // OpenStreetMap attribution.
    if (gsWorldPlaces.length) {
      const credit = document.createElement("p");
  
      credit.style.cssText =
        "grid-column:1/-1;font-size:12px;" +
        "color:#777;margin:8px 0";
  
      credit.textContent =
        "Nearby places: © OpenStreetMap contributors. " +
        "Dietary compatibility is not yet checked.";
  
      analyzerGrid.appendChild(credit);
    }
  
    // Previous / Next navigation.
    if (totalPages > 1) {
      const pagination = document.createElement("div");
  
      pagination.setAttribute("role", "navigation");
      pagination.setAttribute(
        "aria-label",
        "Restaurant recommendation pages"
      );
  
      pagination.style.cssText =
        "grid-column:1/-1;display:flex;" +
        "align-items:center;justify-content:space-between;" +
        "gap:10px;width:100%;box-sizing:border-box;" +
        "margin:12px 0;padding:4px 0";
  
      const createPageButton = (
        label,
        disabled,
        action,
        ariaLabel
      ) => {
        const button = document.createElement("button");
  
        button.type = "button";
        button.textContent = label;
        button.disabled = disabled;
        button.setAttribute("aria-label", ariaLabel);
  
        button.style.cssText =
          "min-width:88px;padding:9px 12px;" +
          "border:1.5px solid #591536;" +
          "border-radius:999px;background:#fff;" +
          "color:#591536;font:inherit;font-size:12px;" +
          "font-weight:700;cursor:pointer;";
  
        if (disabled) {
          button.style.opacity = "0.4";
          button.style.cursor = "not-allowed";
        }
  
        button.addEventListener("click", action);
  
        return button;
      };
  
      const previous = createPageButton(
        "Previous",
        gsWorldPage === 0,
        () => {
          gsWorldPage--;
          gsDrawWorldwideResults();
        },
        "Show previous 4 restaurants"
      );
  
      const pageLabel = document.createElement("span");
  
      pageLabel.textContent =
        `Showing ${startIndex + 1}–${endIndex} of ${allCards.length}`;
  
      pageLabel.style.cssText =
        "font-size:12px;color:#666;" +
        "text-align:center;flex:1;white-space:nowrap";
  
      const next = createPageButton(
        "Next",
        gsWorldPage >= totalPages - 1,
        () => {
          gsWorldPage++;
          gsDrawWorldwideResults();
        },
        "Show next 4 restaurants"
      );
  
      pagination.append(
        previous,
        pageLabel,
        next
      );
  
      analyzerGrid.appendChild(pagination);
    }
  }
  

  async function gsFetchWorldwideRestaurants(
    key,
    latitude,
    longitude,
    radiusMiles
  ) {
    const request = ++gsWorldRequest;

    gsWorldController?.abort();

    const controller = new AbortController();
    gsWorldController = controller;

    gsWorldPlaces = [];
    gsWorldPage = 0;
    gsWorldState = "loading";
    gsDrawWorldwideResults();

   
    try {
      const params = new URLSearchParams({
        lat: String(latitude),
        lon: String(longitude),
        miles: String(radiusMiles)
      });

      const response = await fetch(
        "/api/restaurants?" + params.toString(),
        { signal: controller.signal }
      );

      if (!response.ok) {
        throw new Error(
          `Restaurant search HTTP ${response.status}`
        );
      }

      const data = await response.json();



      if (
        request !== gsWorldRequest ||
        key !== gsWorldKey
      ) return;

      gsWorldPlaces = (data.elements || [])
        .map(item => {
          const lat = Number(
            item.lat ?? item.center?.lat
          );

          const lon = Number(
            item.lon ?? item.center?.lon
          );

          if (
            !item.tags?.name ||
            !Number.isFinite(lat) ||
            !Number.isFinite(lon)
          ) return null;

          if (
            !["node", "way", "relation"].includes(
              item.type
            )
          ) return null;

          return {
            name: item.tags.name,

            cuisine: (
              item.tags.cuisine || ""
            ).replace(/;/g, ", "),

            distance: analyzerDistanceMiles(
              latitude,
              longitude,
              lat,
              lon
            ),

            type: item.type,
            id: Number(item.id)
          };
        })
        .filter(Boolean)
        .filter(place => Number.isFinite(place.id))
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 30);

      gsWorldState = "ready";

    } catch (error) {
      if (
        request !== gsWorldRequest ||
        key !== gsWorldKey
      ) return;

      console.warn(
        "Worldwide restaurants:",
        error
      );

      gsWorldState = "error";
    }

    if (
      request === gsWorldRequest &&
      key === gsWorldKey
    ) {
      gsDrawWorldwideResults();
    }
  }

  // Replace only the results behavior.
  // Keep the existing location input and geocoder.
  renderAnalyzerRecommendations = function () {
    if (!analyzerSearchCenter) {
      gsWorldRequest++;
      gsWorldController?.abort();
      gsWorldKey = "";
      gsWorldPlaces = [];
      gsWorldPage = 0;
      gsWorldState = "idle";
    
      gsDrawWorldwideResults();
      return;
    }
    const latitude = analyzerSearchCenter.lat;
    const longitude = analyzerSearchCenter.lon;

    const miles =
      Number(analyzerRadius.value) || 5;

    const key =
      `${latitude.toFixed(5)},` +
      `${longitude.toFixed(5)},${miles}`;


      if (key !== gsWorldKey || gsWorldState === "error") {

      gsWorldKey = key;

      void gsFetchWorldwideRestaurants(
        key,
        latitude,
        longitude,
        miles
      );
    } else {
      gsDrawWorldwideResults();
    }
  };

  // ==========================================
  // LOGO SCANNER DETECTION FEEDBACK
  // ==========================================

  const gsLogoStyle =
    document.createElement("style");

  gsLogoStyle.textContent = `
    #screen-camera .tracking-status.gs-logo-detected {
      background: #eaffef !important;
      border: 2px solid #238647 !important;
      color: #176a37 !important;
      border-radius: 16px !important;
      padding: 12px 16px !important;
      box-shadow: 0 6px 18px rgba(0,0,0,.15) !important;
      font-weight: 700 !important;
      z-index: 40 !important;
    }
  `;

  document.head.appendChild(gsLogoStyle);

  // Existing targetFound events call this function.
  // Hold success feedback on screen before advancing.
  restaurantDetected = function (index) {
    if (
      state.scanComplete ||
      state.screen !== "camera"
    ) return;

    const restaurant = restaurants[index];

    if (!restaurant) return;

    state.restaurant = index;
    state.scanComplete = true;

    saveRestaurantToRecall(index);

    trackingStatus.textContent =
      "✓ " + restaurant.name + " logo detected!";

    trackingStatus.classList.add(
      "gs-logo-detected"
    );

 

    const version = ++state.flowVersion;

    setTimeout(async () => {
      if (
        version !== state.flowVersion ||
        state.screen !== "camera"
      ) return;

      trackingStatus.classList.remove(
        "gs-logo-detected"
      );

      showCompatibilitySequence();

      await stopAR();

    }, 1100);
  };

  logoScannerBack.addEventListener("click", () => {
    trackingStatus.classList.remove(
      "gs-logo-detected"
    );
  });

  const dietaryFlagRules = [
    {
      profile: "Gus",
      filter: "nutSafe",
      label: "Nut warning",
      pattern: /\b(peanut|peanuts|walnut|walnuts|almond|almonds|cashew|cashews|pistachio|pistachios|pecan|pecans|hazelnut|hazelnuts)\b/i
    },
    {
      profile: "Brad",
      filter: "seafoodSafe",
      label: "Seafood warning",
      pattern: /\b(shrimp|prawn|prawns|crab|lobster|oyster|oysters|mussel|mussels|clam|clams|salmon|tuna|anchovy|anchovies|fish)\b/i
    },
    {
      profile: "Brad",
      filter: "glutenFree",
      label: "Gluten warning",
      pattern: /\b(wheat|barley|rye|semolina|couscous|bulgur)\b/i
    },
    {
      profile: "Jamie",
      filter: "vegan",
      label: "Animal ingredient",
      pattern: /\b(beef|pork|chicken|bacon|ham|milk|butter|cheese|egg|eggs|honey|gelatin|shrimp|salmon|fish)\b/i
    }
  ];

  const MENU_SCAN_STORAGE_KEY = "grub-scrub-menu-scans-v1";
  const RECALL_STORAGE_KEY = "grub-scrub-recall-v1";

  
try {
  localStorage.removeItem("grub-scrub-recall-v1");
  localStorage.removeItem("grub-scrub-menu-scans-v1");
} catch (error) {
  console.warn("Recall reset failed:", error);
}

  // ==========================================
  // CLEAR DEMO RECALL HISTORY ON REFRESH
  // ==========================================

  try {
    localStorage.removeItem(RECALL_STORAGE_KEY);
    localStorage.removeItem(MENU_SCAN_STORAGE_KEY);

    console.info(
      "Grub Scrub: recall history reset on refresh."
    );
  } catch (error) {
    console.warn(
      "Could not reset recall history:",
      error
    );
  }

  // ==========================================
  // END RECALL RESET
  // ==========================================

  function clearMenuARFlags() {
    menuARFlagLayer.replaceChildren();
  }

  function getOCRWords(data) {
    if (Array.isArray(data.words) && data.words.length) {
      return data.words;
    }
    if (!Array.isArray(data.blocks)) return [];

    return data.blocks.flatMap(block =>
      (block.paragraphs || []).flatMap(paragraph =>
        (paragraph.lines || []).flatMap(line =>
          line.words || []
        )
      )
    );
  }

  function getMenuVideoBounds(imageWidth, imageHeight) {
    const container = $(".menu-camera-container");
    const width = container.clientWidth;
    const height = container.clientHeight;
    const scale = Math.max(
  width / imageWidth,
  height / imageHeight
);


    return {
      scale,
      left: (width - imageWidth * scale) / 2,
      top: (height - imageHeight * scale) / 2,
      width,
      height
    };
  }

  function renderMenuARFlags(data, imageWidth, imageHeight) {
    clearMenuARFlags();

    const words = getOCRWords(data);
    const selected = selectedUsers();
    const bounds = getMenuVideoBounds(imageWidth, imageHeight);
    const warnings = [];
    let flagsShown = 0;

    words.forEach(word => {
      if (flagsShown >= 8 || !word.bbox || !word.text) return;

      const text = word.text.replace(/[^a-zA-Z]/g, "").toLowerCase();
      if (!text || Number(word.confidence ?? 100) < 40) return;

    
      const conflicts = dietaryFlagRules.flatMap(rule =>
        selected
          .filter(user =>
            user.filters.includes(rule.filter) &&
            (
              !window.GrubLiveScan ||
              window.GrubLiveScan.includesUser(user.name)
            ) &&
            rule.pattern.test(text)
          )
          .map(user => ({
            ...rule,
            profile: user.name
          }))
      );

      if (!conflicts.length) return;

      const bbox = word.bbox;
      const wordLeft = bounds.left + bbox.x0 * bounds.scale;
      const wordRight = bounds.left + bbox.x1 * bounds.scale;
      const wordCenterY =
        bounds.top + ((bbox.y0 + bbox.y1) / 2) * bounds.scale;

      const flag = document.createElement("div");
      flag.className = "menu-ar-warning";
      flag.style.visibility = "hidden";

      const symbol = document.createElement("span");
      symbol.className = "menu-ar-flag-symbol";
      symbol.innerHTML = `
        <span class="menu-ar-flag-pole"></span>
        <span class="menu-ar-flag-cloth"></span>
      `;

      const label = document.createElement("span");
      label.className = "menu-ar-flag-label";
      label.textContent = conflicts.map(rule =>
        `${rule.profile}: ${rule.label}`
      ).join(" / ");

      flag.append(symbol, label);
      menuARFlagLayer.appendChild(flag);

      const flagWidth = flag.offsetWidth || 170;
      const flagHeight = flag.offsetHeight || 44;

      let x = wordRight + 18;
      if (x + flagWidth > bounds.width - 12) {
        x = wordLeft - flagWidth - 18;
      }
      x = Math.max(12, Math.min(
        x, bounds.width - flagWidth - 12
      ));

      let y = wordCenterY - flagHeight / 2;
      if (flagsShown % 2) y += 10;
      y = Math.max(12, Math.min(
        y, bounds.height - flagHeight - 12
      ));

      flag.style.left = `${x}px`;
      flag.style.top = `${y}px`;
      flag.style.visibility = "visible";

      warnings.push({
        word: text,
        profiles: conflicts.map(rule => rule.profile),
        warnings: conflicts.map(rule => rule.label)
      });
      flagsShown++;
    });

    lastDetectedMenuWarnings = warnings;
    return flagsShown;
  }

  function stopMenuCamera(invalidate = true) {
    menuOCRGeneration++;
    clearMenuARFlags();

    if (invalidate) menuCameraRequest++;

    if (menuCameraStream) {
      menuCameraStream.getTracks().forEach(track => track.stop());
      menuCameraStream = null;
    }

    menuCameraVideo.pause();
    menuCameraVideo.srcObject = null;
  }

  async function startMenuCamera() {
    const request = ++menuCameraRequest;
    stopMenuCamera(false);

    menuPhotoCaptured = false;
    capturedMenuPhoto = "";
    lastRecognizedMenuText = "";
    lastDetectedMenuWarnings = [];

    menuCaptureCanvas.hidden = true;
    menuCameraVideo.hidden = false;
    captureMenuButton.disabled = true;
    captureMenuButton.textContent = "PHOTOGRAPH RESULTS";
    menuCameraStatus.textContent = "Starting camera...";

    if (!navigator.mediaDevices?.getUserMedia) {
      menuCameraStatus.textContent =
        "Camera unavailable. Use HTTPS or localhost.";
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" } }
      });

      if (
        request !== menuCameraRequest ||
        state.screen !== "menuScanner"
      ) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      menuCameraStream = stream;
      menuCameraVideo.srcObject = stream;
      await menuCameraVideo.play();

      if (
        request !== menuCameraRequest ||
        state.screen !== "menuScanner"
      ) {
        stopMenuCamera();
        return;
      }

      captureMenuButton.disabled = false;
      menuCameraStatus.textContent =
        "Point your camera at the restaurant menu to scan.";

      startLiveMenuOCR();
    } catch (error) {
      if (request !== menuCameraRequest) return;
      console.error("Menu camera:", error);
      stopMenuCamera();
      menuCameraStatus.textContent =
        "Camera could not start. Check camera permissions.";
      captureMenuButton.disabled = true;
    }
  }


  async function getMenuOCRWorker() {
    if (!window.Tesseract) {
      throw new Error("Tesseract.js did not load");
    }
  
    if (!menuOCRWorkerPromise) {
      menuOCRWorkerPromise = window.Tesseract.createWorker("eng")
        .then(async worker => {
          // Restaurant menus contain scattered text, prices and headings.
          await worker.setParameters({
            tessedit_pageseg_mode: "11",
            preserve_interword_spaces: "1"
          });
          return worker;
        })
        .catch(error => {
          menuOCRWorkerPromise = null;
          throw error;
        });
    }
  
    return menuOCRWorkerPromise;
  }
  
  async function startLiveMenuOCR() {
    const generation = ++menuOCRGeneration;
  
    const isActive = () =>
      generation === menuOCRGeneration &&
      state.screen === "menuScanner" &&
      !!menuCameraStream;
  
    let worker;
  
    try {
      menuCameraStatus.textContent = "Loading menu text recognition...";
      worker = await getMenuOCRWorker();
    } catch (error) {
      console.error("OCR initialization:", error);
  
      if (isActive()) {
        menuCameraStatus.textContent =
          "OCR unavailable. You can still save a menu photo.";
      }
      return;
    }
  
    if (!isActive()) return;
  
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", {
      willReadFrequently: true
    });
  
    if (!context) return;
  
    let unclearFrames = 0;
  
    function prepareImage(originalPixels, invert = false) {
      const image = context.createImageData(
        canvas.width,
        canvas.height
      );
  
      image.data.set(originalPixels);
      const pixels = image.data;
  
      for (let i = 0; i < pixels.length; i += 4) {
        const gray =
          0.299 * pixels[i] +
          0.587 * pixels[i + 1] +
          0.114 * pixels[i + 2];
  
        // Gentle contrast preserves thin letters.
        let value = Math.max(
          0,
          Math.min(255, (gray - 128) * 1.2 + 128)
        );
  
        if (invert) value = 255 - value;
  
        pixels[i] = value;
        pixels[i + 1] = value;
        pixels[i + 2] = value;
        pixels[i + 3] = 255;
      }
  
      context.putImageData(image, 0, 0);
    }
  
    function scoreOCR(result) {
      const words = getOCRWords(result.data).filter(word =>
        /[a-zA-Z]{2,}/.test(word.text || "") &&
        Number(word.confidence ?? 0) >= 35
      );
  
      const confidence = words.length
        ? words.reduce(
            (sum, word) =>
              sum + Number(word.confidence ?? 0),
            0
          ) / words.length
        : Number(result.data.confidence ?? 0);
  
      return {
        words: words.length,
        confidence,
        score: words.length * 3 + confidence * 0.7
      };
    }
  
    while (isActive()) {
      try {
        const video = menuCameraVideo;
  
        if (video.videoWidth && video.videoHeight) {
          // Enlarge small camera frames for clearer OCR.
          const scale = Math.min(
            2,
            1800 / video.videoWidth
          );
  
          canvas.width = Math.max(
            1,
            Math.round(video.videoWidth * scale)
          );
  
          canvas.height = Math.max(
            1,
            Math.round(video.videoHeight * scale)
          );
  
          context.drawImage(
            video,
            0,
            0,
            canvas.width,
            canvas.height
          );
  
          const original = context.getImageData(
            0,
            0,
            canvas.width,
            canvas.height
          );
  
          menuCameraStatus.textContent =
            "Analyzing menu text...";
  
          // First OCR pass.
          prepareImage(original.data);
  
          let bestResult = await worker.recognize(
            canvas,
            {},
            { text: true, blocks: true }
          );
  
          if (!isActive()) return;
  
          let bestScore = scoreOCR(bestResult);
  
          // Only use a second pass when recognition is unclear.
          if (
            bestScore.words < 3 ||
            bestScore.confidence < 55
          ) {
            prepareImage(original.data, true);
  
            const alternate = await worker.recognize(
              canvas,
              {},
              { text: true, blocks: true }
            );
  
            if (!isActive()) return;
  
            const alternateScore = scoreOCR(alternate);
  
            if (alternateScore.score > bestScore.score) {
              bestResult = alternate;
              bestScore = alternateScore;
            }
          }
  
          if (
            bestScore.words >= 3 &&
            bestScore.confidence >= 45
          ) {
            unclearFrames = 0;
  
            lastRecognizedMenuText =
              (bestResult.data.text || "").trim();
  
            document.dispatchEvent(
              new CustomEvent("grub-live-menu-text", {
                detail: {
                  text: lastRecognizedMenuText
                }
              })
            );
  
            // Keep existing red warning flags.
            renderMenuARFlags(
              bestResult.data,
              canvas.width,
              canvas.height
            );
  
            menuCameraStatus.textContent =
              "Detected: " +
              lastRecognizedMenuText
                .replace(/\s+/g, " ")
                .slice(0, 100);
  
          } else {
            unclearFrames++;
  
            menuCameraStatus.textContent =
              "Move closer, hold steady, or improve lighting.";
  
            if (unclearFrames >= 2) {
              clearMenuARFlags();
              lastDetectedMenuWarnings = [];
            }
          }
        }
  
      } catch (error) {
        console.warn("OCR frame:", error);
  
        if (isActive()) {
          menuCameraStatus.textContent =
            "Could not read menu. Try better lighting.";
        }
      }
  
      if (isActive()) {
        await new Promise(resolve =>
          setTimeout(resolve, 1200)
        );
      }
    }
  }
  

  // ==========================================
  // SAVE SCANNED MENUS
  // ==========================================

  function createMenuPhotoDataURL(
    sourceCanvas, maxWidth = 720, quality = 0.65
  ) {
    if (!sourceCanvas.width || !sourceCanvas.height) return "";

    const scale = Math.min(1, maxWidth / sourceCanvas.width);
    const output = document.createElement("canvas");
    output.width = Math.max(
      1, Math.round(sourceCanvas.width * scale)
    );
    output.height = Math.max(
      1, Math.round(sourceCanvas.height * scale)
    );

    const context = output.getContext("2d");
    if (!context) return "";

    context.drawImage(
      sourceCanvas, 0, 0, output.width, output.height
    );

    return output.toDataURL("image/jpeg", quality);
  }

  function getSavedMenuScans() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(MENU_SCAN_STORAGE_KEY) || "[]"
      );
      return Array.isArray(saved) ? saved : [];
    } catch (error) {
      return [];
    }
  }

  function saveCapturedMenu() {
    if (!menuPhotoCaptured || !menuCaptureCanvas.width) {
      return false;
    }

    const photo = createMenuPhotoDataURL(
      menuCaptureCanvas, 640, 0.55
    );
    if (!photo) return false;

    const entry = {
      id: Date.now(),
      name: "Scanned Menu",
      photo,
      savedAt: new Date().toISOString(),
      recognizedText: lastRecognizedMenuText,
      potentialWarnings: lastDetectedMenuWarnings,
      analyzed: false
    };

    localStorage.setItem(
      MENU_SCAN_STORAGE_KEY,
      JSON.stringify([entry, ...getSavedMenuScans()].slice(0, 5))
    );

    state.recallOrigin = "scanChoice";
    renderRecallList();
    return true;
  }

  menuScannerBack.addEventListener("click", () => {
    stopMenuCamera();
    renderUsers();
    showScreen("users");
  });

  // ==========================================
  // SAVED MENU RESULTS
  // ==========================================

  function openMenuResults(photo, fromRecall = false) {
    state.menuResultFromRecall = fromRecall;
    menuResultsPhoto.src = photo;
    menuResultsMatchLabel.textContent = "Analysis pending";
    menuResultsProgressFill.style.width = "0%";
    menuResultsProgress.removeAttribute("aria-valuenow");
    menuResultsProgress.setAttribute(
      "aria-valuetext", "Not analyzed"
    );

    menuFlagsMessage.hidden = true;
    menuSaveStatus.textContent = "";
    retakeMenuResultsButton.hidden = fromRecall;
    saveMenuResultsButton.hidden = fromRecall;

    showScreen("menuResults");
  }

  filterFlagsButton.addEventListener("click", () => {
    menuFlagsMessage.hidden = !menuFlagsMessage.hidden;
  });

  retakeMenuResultsButton.addEventListener("click", async () => {
    showScreen("menuScanner");
    await startMenuCamera();
  });

  menuResultsBack.addEventListener("click", async () => {
    if (state.menuResultFromRecall) {
      renderRecallList();
      showScreen("recall");
    } else {
      showScreen("menuScanner");
      await startMenuCamera();
    }
  });

  // ==========================================
  // RECALL LIST
  // ==========================================

  function getRecallList() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(RECALL_STORAGE_KEY) || "[]"
      );
      return Array.isArray(saved)
        ? saved.filter(index =>
            Number.isInteger(index) &&
            index >= 0 &&
            index < restaurants.length
          )
        : [];
    } catch (error) {
      return [];
    }
  }

  function saveRestaurantToRecall(index) {
    try {
      const existing = getRecallList();
      localStorage.setItem(
        RECALL_STORAGE_KEY,
        JSON.stringify([
          index,
          ...existing.filter(i => i !== index)
        ])
      );
    } catch (error) {
      console.warn("Recall save:", error);
    }
  }

  function renderRecallList() {
    recallList.replaceChildren();

    const savedRestaurants = getRecallList();
    const savedMenus = getSavedMenuScans();

    recallEmpty.style.display =
      savedRestaurants.length || savedMenus.length
        ? "none"
        : "block";

    [...savedRestaurants]
      .sort((a, b) =>
        groupCompatibility(restaurants[b]) -
        groupCompatibility(restaurants[a])
      )
      .forEach(index => {
        const restaurant = restaurants[index];
        const percentage = groupCompatibility(restaurant);

        const card = document.createElement("button");
        card.type = "button";
        card.className = "recall-card";
        if (percentage === 100) card.classList.add("full-match");

        const name = document.createElement("span");
        name.className = "recall-restaurant-name";
        name.textContent = restaurant.name;

        const score = document.createElement("span");
        score.className = "recall-score";
        score.textContent = `${percentage}% MATCH`;

        card.append(name, score);

        card.addEventListener("click", () => {
          state.restaurant = index;
          state.activeUser = 0;
          showScreen("menu");
          renderMenu();
        });

        recallList.appendChild(card);
      });

    savedMenus.forEach(item => {
      if (!item?.photo) return;

      const card = document.createElement("button");
      card.type = "button";
      card.className = "recall-card menu-photo-recall";

      const name = document.createElement("span");
      name.className = "recall-restaurant-name";
      name.textContent = item.name || "Scanned Menu";

      const score = document.createElement("span");
      score.className = "recall-score";

      const count = Array.isArray(item.potentialWarnings)
        ? item.potentialWarnings.length
        : 0;

      score.textContent = count
        ? `${count} possible warning${count === 1 ? "" : "s"}`
        : "Not analyzed";

      card.append(name, score);
      card.addEventListener("click", () => {
        openMenuResults(item.photo, true);
      });
      recallList.appendChild(card);
    });
  }

  openRecallButton.addEventListener("click", () => {
    state.recallOrigin = "menu";
    renderRecallList();
    showScreen("recall");
  });

  recallBackButton.addEventListener("click", () => {
    if (state.recallOrigin === "menu") {
      showScreen("menu");
      renderMenu();
    } else if (state.selectedScanType === "analyzer") {
      showScreen("analyzer");
      renderAnalyzerRecommendations();
    } else {
      showScreen("scanChoice");
    }
  });

  // ==========================================
  // 3D FOOD MODELS
  // ==========================================

  function createViewer(meal) {
    const viewer = document.createElement("model-viewer");
    viewer.setAttribute("alt", "3D model of " + meal.name);
    viewer.setAttribute("camera-controls", "");
    viewer.setAttribute("interaction-prompt", "none");
    viewer.setAttribute("loading", "eager");
    viewer.setAttribute("shadow-intensity", "0.8");
    viewer.setAttribute("exposure", "1");

    // Fix Beyond Sushi Miso Soup orientation only.
    if (
      meal.name === "Miso Soup" &&
      meal.model?.includes("beyond_sushi_miso_soup_optimized.glb")
    ) {
      
viewer.setAttribute("orientation", "0deg -90deg 0deg");

      viewer.setAttribute("camera-orbit", "0deg 55deg auto");
    }



    // Lay the 25 new restaurant dishes flat on their plates.
    // Keep all original restaurant models unchanged.
    const isNewModel = Boolean(meal.model) &&
      /\/(?:il-pazzesco|jackson-hole|juniors|orale|deninos)-[^/]+\.glb(?:[?#]|$)/i.test(meal.model);

    if (isNewModel) {
      viewer.setAttribute(
        "orientation",
        
"0deg -90deg 0deg"

      );
    }


   
if (
  !mobile() &&
  !(
    meal.name === "Miso Soup" &&
    meal.model?.includes("beyond_sushi_miso_soup_optimized.glb")
  )
) {
  viewer.setAttribute("auto-rotate", "");
  viewer.setAttribute("rotation-per-second", "15deg");
}


    return viewer;
  }

  async function loadModel(entry, version) {
    if (
      version !== state.menuVersion ||
      state.screen !== "menu"
    ) return;

    await customElements.whenDefined("model-viewer");

    if (
      version !== state.menuVersion ||
      state.screen !== "menu"
    ) return;

    return new Promise(resolve => {
      const { viewer, status, meal } = entry;
      let finished = false;
      let timeout;

      function finish(success, reason) {
        if (finished) return;
        finished = true;
        clearTimeout(timeout);
        viewer.removeEventListener("load", onLoad);
        viewer.removeEventListener("error", onError);

        if (version === state.menuVersion) {
          if (success) {
            status.remove();
          } else {
            viewer.removeAttribute("src");
            status.textContent = "3D model unavailable";
            console.warn("Model failed:", meal.name, reason);
          }
        }
        resolve();
      }

      const onLoad = () => finish(true);
      const onError = event => finish(false, event);

      viewer.addEventListener("load", onLoad);
      viewer.addEventListener("error", onError);
      timeout = setTimeout(
        () => finish(false, "60-second timeout"),
        60000
      );
      viewer.setAttribute("src", meal.model);
    });
  }

  async function loadMobileModels(entries, version) {
    for (const entry of entries) {
      if (
        version !== state.menuVersion ||
        state.screen !== "menu"
      ) return;
      await loadModel(entry, version);
    }
  }

  // ==========================================
  // RESTAURANT MENU
  // ==========================================

  
  // ==========================================
  // MULTI-PROFILE ROTARY MEAL FILTER
  // ==========================================

  // null = original single-profile behavior.
  // A Set = profiles actively selected on the disc.
  let gsDiscGroup = null;

  function gsDiscGroupUsers() {
    const guests = selectedUsers();

    if (gsDiscGroup === null) {
      const current = activeUser();
      return current ? [current] : [];
    }

    // Remove anyone no longer selected for the gathering.
    for (const person of gsDiscGroup) {
      if (!guests.includes(person)) {
        gsDiscGroup.delete(person);
      }
    }

    return [...gsDiscGroup];
  }

  function renderMenu() {
    const restaurant = restaurants[state.restaurant];
    const user = activeUser();

    if (!user) {
      renderUsers();
      showScreen("users");
      return;
    }

    const group = gsDiscGroupUsers();

    // A meal must satisfy EVERY selected profile.
    const meals = group.length
      ? restaurant.meals.filter(meal =>
          group.every(person => fits(meal, person))
        )
      : [];

    restaurantName.textContent = restaurant.name;

    activeUserName.textContent = group.length
      ? group.map(person => person.name).join(" + ")
      : "No profiles selected";

    activeUserRestrictions.textContent =
      group.length === 1
        ? group[0].restrictions.join(" • ")
        : group.length > 1
          ? "Meals suitable for everyone selected"
          : "Tap profiles in the wheel to select them";

    availabilityCount.textContent =
      `${meals.length}/${restaurant.meals.length}`;

    optionsMessage.textContent = !group.length
      ? "select profiles in the wheel"
      : group.length > 1
        ? (meals.length
            ? "shared meal options available"
            : "no shared meal options available")
        : (meals.length
            ? "meal options available"
            : "no meal options available");


    const version = ++state.menuVersion;
    const entries = [];
    menuGrid.replaceChildren();

    meals.forEach(meal => {
      const card = document.createElement("div");
      card.className = "meal-card";

      const picture = document.createElement("div");
      picture.className = "meal-picture";

      const label = document.createElement("div");
      label.className = "meal-name";
      label.textContent = meal.name;

      card.append(picture, label);


      // Show a placeholder for database meals
      // that do not yet have a 3D model.
      if (!meal.model) {
        const placeholder = document.createElement("div");
        placeholder.textContent = "🍽️";

        Object.assign(placeholder.style, {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100%",
          minHeight: "110px",
          width: "100%",
          fontSize: "50px",
          backgroundColor: "#f1ecef"
        });

        picture.appendChild(placeholder);
      }


      if (meal.model) {
        const viewer = createViewer(meal);
        const status = document.createElement("div");

        Object.assign(status.style, {
          position: "absolute",
          inset: "0",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "10px",
          background: "#e8e8e8",
          color: "#666",
          fontSize: "12px",
          textAlign: "center",
          pointerEvents: "none",
          zIndex: "1"
        });

        status.textContent = "Loading 3D food...";
        picture.append(viewer, status);
        entries.push({ viewer, status, meal });
      }

      menuGrid.appendChild(card);
    });

    // Preserve the current open/closed state.
    // The wheel starts closed when a menu first opens.
    renderProfileDisc();

    if (mobile()) {
      loadMobileModels(entries, version);
    } else {
      entries.forEach(entry => loadModel(entry, version));
    }
  }

  // ==========================================
  // PROJECT 2 PROFILE WHEEL RESTORATION
  // ==========================================


  // ==========================================
  // ROTARY PROFILE WHEEL
  // Three profiles visible at a time
  // ==========================================

  let gsRotaryOffset = 0;
  let gsRotaryGesture = null;
  let gsRotaryAnimating = false;
  let gsIgnoreProfileClickUntil = 0;

  function renderProfileDisc() {
    profileButtons.replaceChildren();

    profileDisc.classList.toggle(
      "open",
      state.profileMenuOpen
    );

    // Allow dragging around the open wheel.
    profileDisc.style.pointerEvents =
      state.profileMenuOpen ? "auto" : "none";

    profileDisc.style.touchAction =
      state.profileMenuOpen ? "none" : "auto";

    const restaurant = restaurants[state.restaurant];

    const ordered = selectedUsers().map((user, index) => ({
      user,
      index
    }));

    const active = ordered[state.activeUser];

    const arranged = [
      active,
      ...ordered.filter(item =>
        item.index !== state.activeUser
      )
    ].filter(Boolean);

    // Reset the rotation when the wheel closes.
    if (!state.profileMenuOpen) {
      gsRotaryOffset = 0;
    }

    if (arranged.length) {
      gsRotaryOffset =
        (gsRotaryOffset + arranged.length) %
        arranged.length;
    }

    // Preserve your three original avatar positions.
    const slots = [
      { left: "25px", top: "11px" },
      { right: "2px", top: "2px" },
      { left: "2px", bottom: "2px" }
    ];

    // Show a maximum of three profiles.
    const visible = state.profileMenuOpen
      ? Array.from(
          { length: Math.min(3, arranged.length) },
          (_, i) => arranged[
            (gsRotaryOffset + i) % arranged.length
          ]
        )
      : [active].filter(Boolean);

    visible.forEach((entry, slot) => {
      const user = entry.user;

      const isSelected =
        entry.index === state.activeUser;

      const compatible =
        available(restaurant, user).length > 0;

      const button = document.createElement("button");
      button.type = "button";

      // The first visible profile keeps the
      // larger circle from your original design.
      button.className =
        (!state.profileMenuOpen || slot === 0)
          ? "profile-button active current"
          : "profile-button small";


      // Pink = selected for shared-meal filtering.
      // Burgundy = not selected.
      const includedInGroup = gsDiscGroup === null
      ? isSelected
      : gsDiscGroup.has(user);
    
button.style.backgroundColor = includedInGroup
? "var(--wheel-pink, var(--pink, #b65c91))"
: "var(--wheel-burgundy, var(--burgundy, #591536))";

    button.setAttribute(
      "aria-pressed",
      String(includedInGroup)
    );

      if (state.profileMenuOpen) {
        Object.assign(button.style, slots[slot]);
      } else {
        button.style.right = "4px";
        button.style.bottom = "4px";
      }

      button.style.touchAction = "none";

      button.setAttribute("aria-label", user.name);

      if (isSelected) {
        button.setAttribute("aria-current", "true");
      }

      // Preserve the original profile picture
      // and compatibility indicator.
      button.innerHTML = `
        <span class="profile-main-icon ${
          compatible
            ? "profile-has-options"
            : "profile-no-options"
        }">
          <img
            class="profile-nav-image"
            src="${user.image}"
            alt="${user.name}"
          >
        </span>

        <span class="profile-status-icon ${
          compatible ? "ok" : "bad"
        }">
          <i class="ph ${
            compatible ? "ph-check" : "ph-x"
          }"></i>
        </span>
      `;
      gsFixMissingAvatar(button);
      
button.addEventListener("click", () => {
  // Prevent a swipe from triggering a selection.
  if (Date.now() < gsIgnoreProfileClickUntil) {
    return;
  }

  // First tap opens the rotary wheel.
  if (!state.profileMenuOpen) {
    state.profileMenuOpen = true;
    renderProfileDisc();
    return;
  }

  // Start with the currently active person.
  if (gsDiscGroup === null) {
    gsDiscGroup = new Set(gsDiscGroupUsers());
  }

  // Toggle this person independently.
  if (gsDiscGroup.has(user)) {
    gsDiscGroup.delete(user);
  } else {
    gsDiscGroup.add(user);
  }

  // Update shared meals and keep the wheel open.
  renderMenu();
});


      profileButtons.appendChild(button);
    });

    // Keep the green + button fixed in place.
    addProfileButton.style.display =
      state.profileMenuOpen ? "flex" : "none";

    profileDisc.setAttribute(
      "aria-label",
      state.profileMenuOpen && arranged.length > 3
        ? "Profile wheel. Swipe to rotate through profiles."
        : "Profile wheel"
    );
  }

  // ==========================================
  // ROTARY ANIMATION
  // ==========================================

  function gsRotateProfileDisc(direction) {
    const count = selectedUsers().length;

    if (
      count <= 1 ||
      !state.profileMenuOpen ||
      gsRotaryAnimating
    ) {
      return;
    }

    const advance = () => {
      gsRotaryOffset =
        (gsRotaryOffset + direction + count) % count;

      renderProfileDisc();
    };

    // Respect reduced-motion preferences.
    if (
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    ) {
      advance();
      return;
    }

    gsRotaryAnimating = true;

    const turn = direction > 0 ? -28 : 28;

    const outgoing = profileButtons.animate(
      [
        {
          transform: "rotate(0deg)",
          opacity: 1
        },
        {
          transform: `rotate(${turn}deg)`,
          opacity: 0.08
        }
      ],
      {
        duration: 170,
        easing: "ease-in",
        fill: "forwards"
      }
    );

    outgoing.finished.then(() => {
      advance();
      outgoing.cancel();

      const incoming = profileButtons.animate(
        [
          {
            transform: `rotate(${-turn}deg)`,
            opacity: 0.08
          },
          {
            transform: "rotate(0deg)",
            opacity: 1
          }
        ],
        {
          duration: 180,
          easing: "ease-out"
        }
      );

      incoming.finished.then(
        () => { gsRotaryAnimating = false; },
        () => { gsRotaryAnimating = false; }
      );

    }).catch(() => {
      gsRotaryAnimating = false;
    });
  }

  // ==========================================
  // TOUCH AND MOUSE DRAG SUPPORT
  // ==========================================

  profileDisc.addEventListener(
    "pointerdown",
    event => {
      if (
        !state.profileMenuOpen ||
        selectedUsers().length <= 1 ||
        gsRotaryAnimating ||
        event.target.closest?.("#addProfileButton")
      ) {
        return;
      }

      gsRotaryGesture = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        captured: false
      };
    }
  );

  profileDisc.addEventListener(
    "pointermove",
    event => {
      const gesture = gsRotaryGesture;

      if (
        !gesture ||
        gesture.id !== event.pointerId ||
        gesture.captured
      ) {
        return;
      }

      const distance = Math.hypot(
        event.clientX - gesture.x,
        event.clientY - gesture.y
      );

      if (distance > 12) {
        gesture.captured = true;

        try {
          profileDisc.setPointerCapture(
            event.pointerId
          );
        } catch (_) {
          // Dragging can still finish without capture.
        }
      }
    }
  );

  profileDisc.addEventListener(
    "pointerup",
    event => {
      const gesture = gsRotaryGesture;

      if (
        !gesture ||
        gesture.id !== event.pointerId
      ) {
        return;
      }

      gsRotaryGesture = null;

      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;

      if (Math.hypot(dx, dy) < 32) {
        return;
      }

      // Prevent a swipe from triggering a profile tap.
      gsIgnoreProfileClickUntil =
        Date.now() + 500;

      const movement =
        Math.abs(dx) >= Math.abs(dy) ? dx : dy;

      gsRotateProfileDisc(
        movement < 0 ? 1 : -1
      );
    }
  );

  profileDisc.addEventListener(
    "pointercancel",
    () => {
      gsRotaryGesture = null;
    }
  );


  addProfileButton.addEventListener("click", () => {
    state.profileMenuOpen = false;
    renderUsers();
    showScreen("users");
  });



  


  // ==========================================
  // ORIGINAL ROTARY DISC + COLLAPSED PROFILE BAR
  // ==========================================

  // Keep the original rotary renderer and positions.
  const gsOriginalProfileRender = renderProfileDisc;

  const gsProfileBar = document.createElement("button");
  gsProfileBar.type = "button";
  gsProfileBar.className = "gs-profile-bar";
  gsProfileBar.setAttribute(
    "aria-label",
    "Open selected food profiles"
  );

  // First-use swipe tooltip.
  const gsSwipeHint = document.createElement("div");
  gsSwipeHint.className = "gs-rotary-swipe-hint";
  gsSwipeHint.setAttribute("role", "tooltip");

  const gsSwipeHintText = document.createElement("span");
  gsSwipeHintText.textContent =
    "↻ Swipe around the dial to browse profiles";

  const gsSwipeHintDismiss = document.createElement("button");
  gsSwipeHintDismiss.type = "button";
  gsSwipeHintDismiss.className = "gs-rotary-hint-dismiss";
  gsSwipeHintDismiss.textContent = "×";
  gsSwipeHintDismiss.setAttribute(
    "aria-label",
    "Dismiss swipe tip"
  );

  gsSwipeHint.append(
    gsSwipeHintText,
    gsSwipeHintDismiss
  );

  profileDisc.classList.add("gs-profile-enhanced");
  profileDisc.append(gsProfileBar, gsSwipeHint);

  
  // Show the swipe tooltip again on every full page reload.
  let gsSwipeHintSeen = false;

  function gsDismissSwipeHint() {
    gsSwipeHintSeen = true;
    gsSwipeHint.hidden = true;
  }


  gsSwipeHintDismiss.addEventListener(
    "pointerdown",
    event => event.stopPropagation()
  );

  gsSwipeHintDismiss.addEventListener(
    "click",
    gsDismissSwipeHint
  );

  // Open the real rotary wheel.
  gsProfileBar.addEventListener("click", () => {
    state.profileMenuOpen = true;
    gsRotaryOffset = 0;
    renderProfileDisc();
  });

  // Preserve the original wheel renderer.
  renderProfileDisc = function () {
    gsOriginalProfileRender();

    const opened = state.profileMenuOpen;

    // Allow the collapsed bar to be tapped.
    profileDisc.style.pointerEvents = "auto";

    gsProfileBar.hidden = opened;

    // The original rotary wheel rotates when there
    // are more than three available profiles.
    gsSwipeHint.hidden = gsSwipeHintSeen;

    if (opened) {
      // Keep all original absolute positions, classes,
      // green/red indicators, and swipe gestures.
      // Only slightly enlarge selected SMALL circles.
      profileButtons
        .querySelectorAll(".profile-button")
        .forEach(button => {
          const selected =
            button.getAttribute("aria-pressed") === "true";

          button.classList.toggle(
            "gs-profile-selected",
            selected
          );
        });

      return;
    }

    // Rebuild the closed horizontal profile-photo bar.
    const selected = gsDiscGroupUsers();

    const photos = document.createElement("span");
    photos.className = "gs-profile-bar-photos";

    selected.slice(0, 4).forEach(user => {
      const img = document.createElement("img");

      img.src = user.image || gsDefaultAvatar;
      img.alt = user.name;

      img.onerror = () => {
        img.onerror = null;
        img.src = gsDefaultAvatar;
      };

      photos.appendChild(img);
    });

    if (selected.length > 4) {
      const more = document.createElement("span");
      more.className = "gs-profile-more";
      more.textContent = `+${selected.length - 4}`;
      photos.appendChild(more);
    }

    const label = document.createElement("span");
    label.className = "gs-profile-bar-label";

    label.textContent = selected.length
  ? ""
  : "Select profiles";

    const caret = document.createElement("i");
    caret.className = "ph ph-caret-up";
    caret.setAttribute("aria-hidden", "true");

    gsProfileBar.replaceChildren(
      photos,
      label,
      caret
    );
  };

  // Close the wheel by tapping outside it.
  document.addEventListener("pointerdown", event => {
    if (
      state.screen !== "menu" ||
      !state.profileMenuOpen ||
      profileDisc.contains(event.target)
    ) {
      return;
    }

    state.profileMenuOpen = false;
    renderProfileDisc();
  });

  // Hide the tooltip after the user swipes.
  let gsSwipeStart = null;

  profileDisc.addEventListener("pointerdown", event => {
    if (
      !state.profileMenuOpen ||
      gsSwipeHintSeen ||
      selectedUsers().length <= 1
    ) {
      return;
    }

    gsSwipeStart = {
      x: event.clientX,
      y: event.clientY
    };
  });

  profileDisc.addEventListener("pointerup", event => {
    if (!gsSwipeStart) return;

    const distance = Math.hypot(
      event.clientX - gsSwipeStart.x,
      event.clientY - gsSwipeStart.y
    );

    gsSwipeStart = null;

    if (distance > 32) {
      gsDismissSwipeHint();
    }
  });

  profileDisc.addEventListener("pointercancel", () => {
    gsSwipeStart = null;
  });

  // ==========================================
  // CLOSED BAR + TOOLTIP STYLING
  // ==========================================

  const gsProfileStyles = document.createElement("style");

  gsProfileStyles.textContent = `

    /* Closed state matches your approved image */
    #screen-menu
    #profileDisc.gs-profile-enhanced:not(.open) {
      width: min(250px, calc(100vw - 20px)) !important;
      height: 60px !important;
      right: max(8px, env(safe-area-inset-right)) !important;
      pointer-events: auto !important;
    }

    #screen-menu
    #profileDisc.gs-profile-enhanced:not(.open)
    .profile-buttons {
      display: none !important;
    }

    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-profile-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;

      width: 100%;
      height: 60px;
      padding: 7px 13px;

      border: 2px solid #591536;
      border-radius: 999px;

      background: white;
      color: #591536;

      box-shadow: 0 5px 13px rgba(0,0,0,.17);

      font-size: 13px;
      font-weight: 700;
      pointer-events: auto;
    }

    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-profile-bar-photos {
      display: flex;
      align-items: center;
      min-width: 0;
    }

    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-profile-bar-photos img {
      width: 37px;
      height: 37px;

      object-fit: cover;
      border: 2px solid white;
      border-radius: 50%;

      background: #ddd;
      margin-left: -9px;

      box-shadow: 0 0 0 1px #9e528a;
    }

    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-profile-bar-photos img:first-child {
      margin-left: 0;
    }

    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-profile-bar-label {
      flex: 1;
      white-space: nowrap;
      text-align: center;
    }

    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-profile-more {
      margin-left: 5px;
    }
/* Automatically fit the closed bar to its contents */
#screen-menu #profileDisc.gs-profile-enhanced:not(.open) {
  width: max-content !important;
  max-width: calc(100vw - 20px);
}

#screen-menu #profileDisc.gs-profile-enhanced:not(.open)
.gs-profile-bar {
  width: max-content;
}

#screen-menu #profileDisc.gs-profile-enhanced
.gs-profile-bar-label:empty {
  display: none;
}
    /* Preserve the original circular rotary wheel.
       No grid, arrows, or manual position overrides. */

   
    /* All selected circles have the same smaller size */
#screen-menu #profileDisc.gs-profile-enhanced.open
.profile-button.gs-profile-selected {
  width: 74px !important;
  height: 74px !important;
  z-index: 6;
}

#screen-menu #profileDisc.gs-profile-enhanced.open
.profile-button.gs-profile-selected .profile-main-icon {
  width: 58px !important;
  height: 58px !important;
}

   /* Selected profiles grow, regardless of wheel position */
#screen-menu #profileDisc.gs-profile-enhanced.open
.profile-button[aria-pressed="true"] {
  width: 74px !important;
  height: 74px !important;
  z-index: 6;
}

#screen-menu #profileDisc.gs-profile-enhanced.open
.profile-button[aria-pressed="true"] .profile-main-icon {
  width: 58px !important;
  height: 58px !important;
}

/* Unselected profiles shrink */
#screen-menu #profileDisc.gs-profile-enhanced.open
.profile-button[aria-pressed="false"] {
  width: 62px !important;
  height: 62px !important;
}

#screen-menu #profileDisc.gs-profile-enhanced.open
.profile-button[aria-pressed="false"] .profile-main-icon {
  width: 48px !important;
  height: 48px !important;
}

/* Give every selected profile the same checkmark size */
#screen-menu #profileDisc.gs-profile-enhanced.open
.profile-button[aria-pressed="true"] .profile-status-icon {
  width: 23px !important;
  height: 23px !important;
  right: 1px !important;
  bottom: 3px !important;
}

    /* Swipe tooltip */
    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-rotary-swipe-hint {
      position: absolute;
      z-index: 30;

      right: 0;
      top: -66px;

      display: flex;
      align-items: center;
      gap: 10px;

      width: max-content;
      max-width: min(260px, calc(100vw - 32px));

      padding: 11px 12px;

      border: 1px solid #591536;
      border-radius: 12px;

      background: white;
      color: #591536;

      box-shadow: 0 5px 15px rgba(0,0,0,.14);

      font-size: 12px;
      font-weight: 700;
      line-height: 1.3;

      pointer-events: auto;
    }

    /* Little pointer toward the rotary disc */
    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-rotary-swipe-hint::after {
      content: "";
      position: absolute;

      right: 25px;
      bottom: -7px;

      width: 12px;
      height: 12px;

      background: white;
      border-right: 1px solid #591536;
      border-bottom: 1px solid #591536;

      transform: rotate(45deg);
    }

    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-rotary-hint-dismiss {
      flex-shrink: 0;

      width: 24px;
      height: 24px;
      padding: 0;

      border: 0;
      border-radius: 50%;

      background: #f1e8ee;
      color: #591536;

      font-size: 20px;
      line-height: 1;
    }

    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-profile-bar[hidden],
    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-rotary-swipe-hint[hidden] {
      display: none !important;
    }
  `;

  document.head.appendChild(gsProfileStyles);


  // ==========================================
  // FIXED-TRACK ROTARY: MOVE BEADS, NOT THE SVG
  // ==========================================

  const gsBeadArc = profileDisc.querySelector(".profile-arc");
  const gsBeadPath = gsBeadArc?.querySelector("path");
  const gsPreviousWheelRender = renderProfileDisc;

  let gsBeadGesture = null;
  let gsBeadFrame = 0;
  let gsBeadBusy = false;

  // Positions are spaced far enough apart for
  // the 74px profile circles to avoid overlapping.
  function gsBeadSlots(count) {
    if (count === 1) {
      return { positions: [0.5], gap: 0 };
    }

    if (count === 2) {
      return { positions: [0.25, 0.75], gap: 0.5 };
    }

    return {
      positions: [0.12, 0.5, 0.88],
      gap: 0.38
    };
  }

  // Place each circle on the existing SVG path.
  // The dark path itself never changes position.
  function gsPlaceBeads(shift = 0) {
    if (!state.profileMenuOpen || !gsBeadPath) return;

    const beads = [
      ...profileButtons.querySelectorAll(".profile-button")
    ];

    if (!beads.length) return;

    const { positions, gap } = gsBeadSlots(beads.length);
    const period = gap * beads.length;

    const pathLength = gsBeadPath.getTotalLength();
    const svgBox = gsBeadArc.getBoundingClientRect();
    const wheelBox = profileDisc.getBoundingClientRect();
    const view = gsBeadArc.viewBox.baseVal;

    const scaleX = svgBox.width / view.width;
    const scaleY = svgBox.height / view.height;

    beads.forEach((bead, index) => {
      let position = positions[index] + shift;

      if (gap && position < 0) {
        position += period;
      }

      if (gap && position >= period) {
        position -= period;
      }

      // An avatar gently disappears at one end
      // and reappears at the other end of the track.
      const opacity = position < 0 || position > 1
        ? 0
        : Math.min(
            1,
            position / 0.07,
            (1 - position) / 0.07
          );

      const point = gsBeadPath.getPointAtLength(
        Math.max(0, Math.min(1, position)) * pathLength
      );

      const x =
        svgBox.left - wheelBox.left +
        (point.x - view.x) * scaleX -
        bead.offsetWidth / 2;

      const y =
        svgBox.top - wheelBox.top +
        (point.y - view.y) * scaleY -
        bead.offsetHeight / 2;

      Object.assign(bead.style, {
        left: `${x}px`,
        top: `${y}px`,
        right: "auto",
        bottom: "auto",
        opacity: String(Math.max(0, opacity)),
        transform: "none"
      });
    });
  }

  // Preserve the existing renderer and all
  // profile-selection functionality.
  renderProfileDisc = function () {
    gsPreviousWheelRender();

    if (state.profileMenuOpen) {
      gsPlaceBeads();
    }
  };

  // Sample points along the SVG for finger tracking.
  const gsBeadLength =
    gsBeadPath?.getTotalLength() || 1;

  const gsBeadSamples = gsBeadPath
    ? Array.from({ length: 101 }, (_, index) => ({
        fraction: index / 100,
        point: gsBeadPath.getPointAtLength(
          gsBeadLength * index / 100
        )
      }))
    : [];

  function gsNearestTrackFraction(event) {
    const box = gsBeadArc.getBoundingClientRect();
    const view = gsBeadArc.viewBox.baseVal;

    const x =
      (event.clientX - box.left) *
      view.width / box.width + view.x;

    const y =
      (event.clientY - box.top) *
      view.height / box.height + view.y;

    let closest = 0;
    let distance = Infinity;

    for (const sample of gsBeadSamples) {
      const dx = x - sample.point.x;
      const dy = y - sample.point.y;
      const value = dx * dx + dy * dy;

      if (value < distance) {
        distance = value;
        closest = sample.fraction;
      }
    }

    return closest;
  }

  // Animate individual beads along the fixed curve.
  function gsAnimateBeadShift(from, to) {
    cancelAnimationFrame(gsBeadFrame);

    const change = to !== 0 ? Math.sign(to) : 0;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const duration = reduceMotion ? 0 : 260;
    const start = performance.now();

    gsBeadBusy = true;

    function frame(now) {
      const t = duration
        ? Math.min(1, (now - start) / duration)
        : 1;

      const ease = 1 - Math.pow(1 - t, 3);

      gsPlaceBeads(
        from + (to - from) * ease
      );

      if (t < 1) {
        gsBeadFrame = requestAnimationFrame(frame);
      } else {
        gsBeadBusy = false;

        if (change) {
          gsRotaryOffset = (
            gsRotaryOffset -
            change +
            selectedUsers().length
          ) % selectedUsers().length;
        }

        renderProfileDisc();
      }
    }

    gsBeadFrame = requestAnimationFrame(frame);
  }

  // Capture new gestures before the old
  // rotate-and-fade swipe handlers.
  profileDisc.addEventListener(
    "pointerdown",
    event => {
      if (
        !state.profileMenuOpen ||
        selectedUsers().length < 2 ||
        gsBeadBusy ||
        (
          event.pointerType === "mouse" &&
          event.button !== 0
        ) ||
        event.target.closest?.(
          "#addProfileButton, .add-profile, .gs-rotary-swipe-hint"
        )
      ) return;

      gsBeadGesture = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        at: gsNearestTrackFraction(event),
        shift: 0,
        moved: false
      };

      event.stopImmediatePropagation();
    },
    true
  );

  // Follow the finger continuously while dragging.
  profileDisc.addEventListener(
    "pointermove",
    event => {
      const gesture = gsBeadGesture;

      if (
        !gesture ||
        gesture.id !== event.pointerId
      ) return;

      const { gap } = gsBeadSlots(
        profileButtons.querySelectorAll(
          ".profile-button"
        ).length
      );

      const travelled = Math.hypot(
        event.clientX - gesture.x,
        event.clientY - gesture.y
      );

      if (travelled > 8 && !gesture.moved) {
        gesture.moved = true;

        try {
          profileDisc.setPointerCapture(
            event.pointerId
          );
        } catch (_) {}
      }

      if (gesture.moved) {
        gesture.shift = Math.max(
          -gap,
          Math.min(
            gap,
            gsNearestTrackFraction(event) -
            gesture.at
          )
        );

        gsPlaceBeads(gesture.shift);

        event.preventDefault();
      }

      event.stopImmediatePropagation();
    },
    { capture: true, passive: false }
  );

  // Smoothly settle into the next position.
  profileDisc.addEventListener(
    "pointerup",
    event => {
      const gesture = gsBeadGesture;

      if (
        !gesture ||
        gesture.id !== event.pointerId
      ) return;

      gsBeadGesture = null;

      if (gesture.moved) {
        // Prevent a drag from selecting a profile.
        gsIgnoreProfileClickUntil =
          Date.now() + 500;

        gsDismissSwipeHint();

        const { gap } = gsBeadSlots(
          profileButtons.querySelectorAll(
            ".profile-button"
          ).length
        );

        const target =
          Math.abs(gesture.shift) >= 0.09
            ? Math.sign(gesture.shift) * gap
            : 0;

        gsAnimateBeadShift(
          gesture.shift,
          target
        );
      }

      event.stopImmediatePropagation();
    },
    true
  );

  // Restore positions if the gesture is interrupted.
  profileDisc.addEventListener(
    "pointercancel",
    event => {
      if (
        !gsBeadGesture ||
        gsBeadGesture.id !== event.pointerId
      ) return;

      const shift = gsBeadGesture.shift;
      gsBeadGesture = null;

      gsAnimateBeadShift(shift, 0);
      event.stopImmediatePropagation();
    },
    true
  );


  // ==========================================
  // SCAN AGAIN
  // ==========================================

  scanAgainButton.addEventListener("click", async () => {
    if (state.selectedScanType === "analyzer") {
      showScreen("analyzer");
      renderAnalyzerRecommendations();
      return;
    }

    if (state.selectedScanType === "menu") {
      showScreen("menuScanner");
      await startMenuCamera();
      return;
    }

    state.selectedScanType = "logo";
    state.scanComplete = false;
    state.flowVersion++;
    trackingStatus.textContent = "Starting logo camera...";
    showScreen("camera");
    await restartAR();
  });

  // ==========================================
  // HOUSE SALAD 3D HOTSPOTS
  // ==========================================

  let detailReady = false;
  let detailFailed = false;
  let selectedIngredient = null;

  const INGREDIENT_NAMES = {
    lettuce: "Lettuce",
    tomato: "Tomatoes",
    cucumber: "Cucumbers"
  };

  const HOTSPOT_DEFAULTS = {
    lettuce: { x: -0.24, y: 0.26, z: 0.08 },
    tomato: { x: -0.10, y: 0.05, z: 0.36 },
    cucumber: { x: 0.34, y: -0.08, z: 0.40 }
  };

  const HOTSPOT_STORAGE_KEY =
    "grub-scrub-salad-hotspots-v3";

  let savedHotspots = {};

  try {
    const saved = JSON.parse(
      localStorage.getItem(HOTSPOT_STORAGE_KEY) || "{}"
    );
    if (saved && typeof saved === "object") {
      savedHotspots = saved;
    }
  } catch (error) {
    console.warn("Hotspot storage:", error);
  }

  function hideHotspot() {
    hotspot.classList.add("is-hidden");
    hotspot.setAttribute("aria-hidden", "true");
  }

  function positionString(point) {
    return (
      point.x.toFixed(5) + "m " +
      point.y.toFixed(5) + "m " +
      point.z.toFixed(5) + "m"
    );
  }

  function getDefaultHotspot(part) {
    const preset = HOTSPOT_DEFAULTS[part];
    if (!preset || !detailReady) return null;

    const dimensions = detailViewer.getDimensions();
    const center = detailViewer.getBoundingBoxCenter();

    return {
      position: positionString({
        x: center.x + preset.x * (dimensions.x || 1),
        y: center.y + preset.y * (dimensions.y || 1),
        z: center.z + preset.z * (dimensions.z || 1)
      }),
      normal: "0m 1m 0m"
    };
  }

  function getHotspotPosition(part) {
    const stored = savedHotspots[part];

    if (
      stored &&
      typeof stored.position === "string" &&
      typeof stored.normal === "string"
    ) return stored;

    return getDefaultHotspot(part);
  }

  function showIngredientHotspot(part) {
    selectedIngredient = part;

    if (!detailReady || !part) {
      hideHotspot();
      return;
    }

    const coordinates = getHotspotPosition(part);
    if (!coordinates) {
      hideHotspot();
      return;
    }

    hotspotLabel.textContent = INGREDIENT_NAMES[part];
    hotspot.classList.toggle(
      "label-left", part === "cucumber"
    );

    try {
      detailViewer.updateHotspot({
        name: "hotspot-ingredient",
        position: coordinates.position,
        normal: coordinates.normal
      });

      hotspot.classList.remove("is-hidden");
      hotspot.setAttribute("aria-hidden", "false");
    } catch (error) {
      console.error("Hotspot positioning:", error);
      hideHotspot();
    }
  }

  function selectIngredient(part) {
    if (selectedIngredient === part) {
      selectedIngredient = null;
      hideHotspot();

      ingredientButtons.querySelectorAll("button")
        .forEach(button => button.classList.remove("active"));

      detailViewer.setAttribute("auto-rotate", "");
      return;
    }

    selectedIngredient = part;

    ingredientButtons.querySelectorAll("button")
      .forEach(button => {
        button.classList.toggle(
          "active",
          button.dataset.part === part
        );
      });

    detailViewer.removeAttribute("auto-rotate");
    showIngredientHotspot(part);
  }

  detailViewer.addEventListener("load", () => {
    detailReady = true;
    detailFailed = false;
    showDishStatus("");

    if (selectedIngredient) {
      showIngredientHotspot(selectedIngredient);
    }
  });

  detailViewer.addEventListener("error", error => {
    detailReady = false;
    detailFailed = true;
    hideHotspot();
    console.error("Salad model:", error);

    if (state.screen === "dish") {
      showDishStatus(
        "House Salad 3D model could not load."
      );
    }
  });

  function openHeroDish(meal) {
    if (state.restaurant !== 0 || !meal.heroAR) return;

    dishRestaurant.textContent = "P.S. Kitchen";
    dishName.textContent = "House Salad";
    ingredientButtons.replaceChildren();
    selectedIngredient = null;
    hideHotspot();

    meal.ingredients.forEach(ingredient => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ingredient-button";
      button.textContent = ingredient.name;
      button.dataset.part = ingredient.part;

      button.addEventListener("click", () => {
        selectIngredient(ingredient.part);
      });

      ingredientButtons.appendChild(button);
    });

    showScreen("dish");
    showDishStatus(
      detailReady
        ? ""
        : detailFailed
          ? "House Salad 3D model could not load."
          : "Loading House Salad..."
    );

    detailViewer.setAttribute("auto-rotate", "");

    if (!detailViewer.getAttribute("src")) {
      detailViewer.setAttribute("src", SALAD_URL);
    }
  }

  backToMenu.addEventListener("click", () => {
    hideHotspot();
    showScreen("menu");
    renderMenu();
  });

  // ==========================================
  // INITIALIZE
  // ==========================================

  // ==========================================
  // GRUB SCRUB - BACK BUTTON NAVIGATION
  // ==========================================

  function goBackFromScreen(screenName) {

    // Go back to the starting screen.
    if (screenName === "plans") {
      showScreen("title");
      return;
    }
    
// Food Profiles return directly to Home.
if (screenName === "users") {
  showScreen("title");
  return;
}

    // Leave temporary loading/result screens safely.
    if (
      screenName === "loading" ||
      screenName === "result"
    ) {
      state.flowVersion++;

      if (state.selectedScanType === "analyzer") {
        showScreen("analyzer");
        renderAnalyzerRecommendations();
      } else {
        renderUsers();
        showScreen("users");
      }
      return;
    }

   
    // Return to the discovery screen used to open the meals.
    if (screenName === "menu") {
      state.profileMenuOpen = false;
      state.flowVersion++;

      if (state.selectedScanType === "analyzer") {
        showScreen("analyzer");
        renderAnalyzerRecommendations();

      } else if (state.selectedScanType === "menu") {
        showScreen("menuScanner");

        startMenuCamera().catch(error => {
          console.error(
            "Could not restart menu camera:",
            error
          );
        });

      } else {
        state.selectedScanType = "logo";
        state.scanComplete = false;

        trackingStatus.classList.remove(
          "gs-logo-detected"
        );

        trackingStatus.textContent =
          "Starting logo camera...";

        showScreen("camera");

        restartAR().catch(error => {
          console.error(
            "Could not restart logo camera:",
            error
          );
        });
      }

      return;
    }
  }


  // Add arrows only where a back button
  // does not already exist in your HTML.

  const screensNeedingBackButtons = [
    "plans",
    "users",
    "loading",
    "result",
    "menu"
  ];

  screensNeedingBackButtons.forEach(screenName => {

    const screen = screens[screenName];

    if (!screen) return;

    // Prevent duplicate back buttons.
    if (screen.querySelector(".gs-global-back")) {
      return;
    }

    const backButton = document.createElement("button");

    backButton.type = "button";
    backButton.className = "gs-global-back";

    backButton.setAttribute(
      "aria-label",
      "Go back"
    );

    backButton.innerHTML =
      '<i class="ph ph-arrow-left"></i>';

    backButton.addEventListener("click", () => {
      goBackFromScreen(screenName);
    });

    screen.appendChild(backButton);
  });

  // ==========================================
  // STANDARDIZE EXISTING BACK ARROWS
  // ==========================================

  // These buttons already have working JavaScript.
  // We only update their appearance, not their actions.

  const existingBackButtons = [
    scannerChoiceBack,
    analyzerBack,
    menuScannerBack,
    logoScannerBack,
    menuResultsBack,
    recallBackButton,
    backToMenu
  ];

  existingBackButtons.forEach(button => {
    if (!button) return;

    button.classList.add("gs-existing-back");

    button.innerHTML =
      '<i class="ph ph-arrow-left"></i>';

    button.setAttribute(
      "aria-label",
      "Go back"
    );
  });

  // ==========================================
  // END BACK BUTTON NAVIGATION
  // ==========================================


  // ==========================================
  
  // ==========================================
  // GRUB SCRUB - ALL MEAL LABELS
  // PROJECT 2 STYLE + REAL 3D HOTSPOTS
  // ==========================================

  // Demo labels, not verified ingredient lists.
  // House Salad keeps its original hotspot logic.

  const GS_MEAL_LABELS = {
    "Sweet Potato & Red Rice Bowl": [
      "Sweet potato",
      "Red rice"
    ],
    "Salmon & Brussels Sprouts": [
      "Salmon",
      "Brussels sprouts"
    ],
    "Mac and Cheese": [
      "Pasta",
      "Cheese"
    ],
    "Pork Belly Tonkotsu Ramen": [
      "Pork belly",
      "Noodles",
      "Broth"
    ],
    "Shoyu Ramen": [
      "Noodles",
      "Shoyu-style broth"
    ],
    "Vegan Assam Fish Head": [
      "Plant-based fish alternative",
      "Assam-style sauce"
    ],
    "Vegan Hainanese Chicken Rice": [
      "Plant-based chicken alternative",
      "Rice"
    ]
  };

  const GS_HOTSPOT_KEY =
    "grub-scrub-meal-hotspots-v1";

  let gsCurrentMeal = null;
  let gsSelectedLabel = null;
  let gsWaitingForPosition = false;
  let gsPointerStart = null;

  // ------------------------------------------
  // SAVED HOTSPOT COORDINATES
  // ------------------------------------------

  function gsReadHotspots() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(GS_HOTSPOT_KEY) || "{}"
      );

      return saved && typeof saved === "object"
        ? saved
        : {};
    } catch (error) {
      return {};
    }
  }

  let gsSavedHotspots = gsReadHotspots();

  function gsHotspotKey(meal, ingredient) {
    return (
      restaurants[state.restaurant].name +
      "::" +
      meal.name +
      "::" +
      ingredient
    );
  }

  
 
  function gsGetSavedPosition(meal, ingredient) {
    const restaurant = restaurants[state.restaurant].name;
    const key = gsHotspotKey(meal, ingredient);

    const saved = gsSavedHotspots[key];
    if (saved?.position && saved?.normal) return saved;

    const approved = window.GSMealDB?.getPosition(
      restaurant, meal.name, ingredient
    );

    if (approved?.position && approved?.normal) {
      return approved;
    }

    // Initial visual anchors for the rice bowl.
    // Converted into 3D positions automatically.
    const referencePoints = {
      "Sweet Potato & Red Rice Bowl": {
        "Sweet potato": [0.46, 0.37],
        "Red rice": [0.44, 0.64]
      }
    };

    const screenPoint =
      referencePoints[meal.name]?.[ingredient];

    if (!screenPoint || !detailViewer.loaded) {
      return null;
    }

    if (
      typeof detailViewer.positionAndNormalFromPoint !== "function"
    ) {
      return null;
    }

    const rect = detailViewer.getBoundingClientRect();

    if (!rect.width || !rect.height) return null;

    const point = detailViewer.positionAndNormalFromPoint(
      screenPoint[0] * rect.width,
      screenPoint[1] * rect.height
    );

    return point ? {
      position: point.position.toString(),
      normal: point.normal.toString()
    } : null;
  }


  function gsSavePosition(meal, ingredient, point) {
    const key = gsHotspotKey(meal, ingredient);

    gsSavedHotspots[key] = {
      position: point.position.toString(),
      normal: point.normal.toString()
    };

    try {
      localStorage.setItem(
        GS_HOTSPOT_KEY,
        JSON.stringify(gsSavedHotspots)
      );
    } catch (error) {
      console.warn(
        "Could not save ingredient hotspot:",
        error
      );
    }
  }

  // ------------------------------------------
  // RESTORE ORIGINAL HOTSPOT APPEARANCE
  // ------------------------------------------

  // The original HTML already contains:
  // ingredientHotspot, hotspotLabel,
  // and the circular hotspot icon.
  // We reuse those elements rather than
  // adding a floating label at the bottom.

  const gsIngredientsPanel =
    ingredientButtons.parentElement;

  const gsIngredientNote =
    document.createElement("p");

  gsIngredientNote.id = "gsIngredientNote";
  gsIngredientNote.className = "gs-ingredient-note";

  gsIngredientsPanel.appendChild(gsIngredientNote);

  function gsHideMealHotspot() {
    gsWaitingForPosition = false;
    gsSelectedLabel = null;
    hideHotspot();
  }

  
function gsShowPositionedLabel(label, coordinates) {
  if (!coordinates) return;

  hotspotLabel.textContent = label;
  hotspot.classList.remove("label-left");

  detailViewer.updateHotspot({
    name: "hotspot-ingredient",
    position: coordinates.position,
    normal: coordinates.normal
  });

  hotspot.classList.remove("is-hidden");
  hotspot.setAttribute("aria-hidden", "false");

  gsKeepLabelVisible();
}

/* PREVENT 3D INGREDIENT LABEL CLIPPING */


let gsLabelFrame = null;

function gsKeepLabelVisible() {
  if (hotspot.classList.contains("is-hidden")) return;

  if (gsLabelFrame !== null) {
    cancelAnimationFrame(gsLabelFrame);
  }

  gsLabelFrame = requestAnimationFrame(() => {
    gsLabelFrame = null;

    const viewer = detailViewer.getBoundingClientRect();
    const margin = 12;

    // Reset previous adjustments.
    hotspot.classList.remove("gs-label-flip");
    hotspotLabel.style.setProperty("--gs-label-shift-x", "0px");
    hotspotLabel.style.setProperty("--gs-label-shift-y", "0px");

    let label = hotspotLabel.getBoundingClientRect();

    // Put the label on the left if the right side is crowded.
    if (label.right > viewer.right - margin) {
      hotspot.classList.add("gs-label-flip");
      label = hotspotLabel.getBoundingClientRect();
    }

    // Keep the complete label inside the 3D viewer.
    const shiftX = Math.max(
      viewer.left + margin - label.left,
      Math.min(0, viewer.right - margin - label.right)
    );

    const shiftY = Math.max(
      viewer.top + margin - label.top,
      Math.min(0, viewer.bottom - margin - label.bottom)
    );

    hotspotLabel.style.setProperty(
      "--gs-label-shift-x",
      `${shiftX}px`
    );

    hotspotLabel.style.setProperty(
      "--gs-label-shift-y",
      `${shiftY}px`
    );
  });
}

detailViewer.addEventListener(
  "camera-change",
  gsKeepLabelVisible
);

window.addEventListener(
  "resize",
  gsKeepLabelVisible
);

  // ------------------------------------------
  
  // ------------------------------------------
  // SELECT AN INGREDIENT
  // ------------------------------------------

  function gsFindVisibleFoodPoint() {
    if (
      !detailViewer.loaded ||
      typeof detailViewer.positionAndNormalFromPoint !== "function"
    ) {
      return null;
    }

    const rect = detailViewer.getBoundingClientRect();

    const samples = [
      [0.50, 0.50],
      [0.43, 0.43],
      [0.57, 0.43],
      [0.43, 0.57],
      [0.57, 0.57],
      [0.50, 0.35],
      [0.35, 0.50],
      [0.65, 0.50],
      [0.50, 0.65]
    ];

    for (const [x, y] of samples) {
      try {
        const point = detailViewer.positionAndNormalFromPoint(
          rect.width * x,
          rect.height * y
        );

        if (point && point.position && point.normal) {
          return {
            position: point.position.toString(),
            normal: point.normal.toString()
          };
        }
      } catch (error) {
        console.warn("Model point:", error);
      }
    }

    return null;
  }

  function gsSelectMealIngredient(label, button) {
    if (!gsCurrentMeal) return;

    // Tap the same ingredient to hide its label.
    if (gsSelectedLabel === label) {
      gsHideMealHotspot();

      ingredientButtons
        .querySelectorAll(".ingredient-button")
        .forEach(item => {
          item.classList.remove("active");
          item.setAttribute("aria-pressed", "false");
        });

      gsIngredientNote.textContent =
        "Choose an ingredient to display its label.";

      detailViewer.setAttribute("auto-rotate", "");
      return;
    }

    gsSelectedLabel = label;

    ingredientButtons
      .querySelectorAll(".ingredient-button")
      .forEach(item => {
        const active = item === button;

        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });

    detailViewer.removeAttribute("auto-rotate");
    hideHotspot();

    const saved = gsGetSavedPosition(gsCurrentMeal, label);
    const coordinates = saved || null;


    if (coordinates) {
      try {
        gsShowPositionedLabel(label, coordinates);

        
gsIngredientNote.textContent =
"Ingredient label displayed on the 3D model.";

      } catch (error) {
        console.error("Could not display label:", error);

        gsIngredientNote.textContent =
          "Tap the food to position this label.";
      }
   
} else {
  const setupMode =
    new URLSearchParams(window.location.search)
      .get("gsLabelAdmin") === "1";

  gsIngredientNote.textContent = setupMode
    ? "Tap the correct ingredient on the 3D model to save its position."
    : "This ingredient's 3D label is not positioned yet.";
}


    gsWaitingForPosition = true;
  }

  // ------------------------------------------


  // ------------------------------------------
  // OPEN ANY MEAL'S DETAIL VIEW
  // ------------------------------------------

  function gsOpenMealDetail(meal) {
    if (!meal) return;


    
    
    // Match the new GLB dishes to the original flat-plate orientation.
    // Original restaurant models are unaffected.
    const isNewFoodGLB = Boolean(meal.model) &&
      /\/(?:il-pazzesco|jackson-hole|juniors|orale|deninos)-[^/]+\.glb(?:[?#]|$)/i.test(meal.model);

    
    // Save the original detail camera settings once.
    const gsOriginalDetailCamera =
      detailViewer.gsOriginalDetailCamera ??= {
        orbit: detailViewer.getAttribute("camera-orbit"),
        target: detailViewer.getAttribute("camera-target")
      };

    // Match the working menu thumbnail orientation.
    detailViewer.setAttribute(
      "orientation",
      isNewFoodGLB
        ? "0deg -90deg 0deg"
        : "0deg 0deg 0deg"
    );

    if (isNewFoodGLB) {
      // Show the plate lying flat, viewed slightly from above.
      detailViewer.setAttribute(
        "camera-orbit",
        "0deg 65deg auto"
      );
      detailViewer.setAttribute(
        "camera-target",
        "auto auto auto"
      );
    } else {
      // Preserve the original restaurant camera settings.
      for (const [name, value] of [
        ["camera-orbit", gsOriginalDetailCamera.orbit],
        ["camera-target", gsOriginalDetailCamera.target]
      ]) {
        if (value === null) {
          detailViewer.removeAttribute(name);
        } else {
          detailViewer.setAttribute(name, value);
        }
      }
    }



    gsCurrentMeal = meal;
    gsHideMealHotspot();

    // House Salad retains the original
    // Project 2 positioned hotspot behavior.
    if (meal.heroAR && state.restaurant === 0) {
      gsIngredientNote.textContent =
        "Tap an ingredient to display " +
        "its label on the 3D model.";

      if (
        detailViewer.getAttribute("src") !==
        SALAD_URL
      ) {
        detailReady = false;
        detailFailed = false;

        detailViewer.removeAttribute("src");
      }

      openHeroDish(meal);
      return;
    }

    // All other meals reuse the same detail screen.
    selectedIngredient = null;
    hideHotspot();

    detailReady = false;
    detailFailed = false;

    dishRestaurant.textContent =
      restaurants[state.restaurant].name;

    dishName.textContent = meal.name;

    ingredientButtons.replaceChildren();

    const labels =
    window.GSMealDB?.getIngredients(
      restaurants[state.restaurant].name,
      meal.name
    ) ||
    GS_MEAL_LABELS[meal.name] ||
    [];


    labels.forEach(label => {
      const button = document.createElement("button");

      button.type = "button";
      button.className = "ingredient-button";
      button.textContent = label;
      button.setAttribute(
        "aria-pressed",
        "false"
      );

      button.addEventListener("click", () => {
        gsSelectMealIngredient(label, button);
      });

      ingredientButtons.appendChild(button);
    });

    if (!labels.length) {
      const message = document.createElement("p");

      message.className = "gs-ingredient-note";
      message.textContent =
        "Ingredient labels are not available " +
        "for this meal yet.";

      ingredientButtons.appendChild(message);
    }

    
const gsSetupMode =
new URLSearchParams(window.location.search)
  .get("gsLabelAdmin") === "1";

gsIngredientNote.textContent = gsSetupMode
? "SETUP MODE: Select an ingredient, then tap its location on the 3D model."
: "Select an ingredient below to display its label on the 3D model. Demo ingredients are not verified restaurant allergen information.";


    showScreen("dish");

    showDishStatus(
      meal.model
        ? "Loading " + meal.name + "..."
        : "3D model unavailable."
    );

    detailViewer.setAttribute(
      "camera-controls",
      ""
    );

    detailViewer.setAttribute(
      "interaction-prompt",
      "none"
    );

    detailViewer.setAttribute(
      "auto-rotate",
      ""
    );

    if (meal.model) {
      detailViewer.removeAttribute("src");
      detailViewer.setAttribute(
        "src",
        meal.model
      );
    } else {
      detailViewer.removeAttribute("src");
    }
  }

  // ------------------------------------------
  // POSITION LABELS ON THE ACTUAL 3D FOOD
  // ------------------------------------------

  // Ignore dragging so normal 3D rotation
  // still works. Short taps position a label.

 
  // POSITION LABELS ON THE ACTUAL 3D FOOD
  // Setup mode only. House Salad remains unchanged.

  document.addEventListener("pointerdown", event => {
    if (!event.composedPath().includes(detailViewer)) {
      return;
    }

    gsPointerStart = {
      x: event.clientX,
      y: event.clientY
    };
  }, true);

  document.addEventListener("pointerup", event => {
    const setupMode =
      new URLSearchParams(window.location.search)
        .get("gsLabelAdmin") === "1";

    if (!setupMode || !gsCurrentMeal ||
        gsCurrentMeal.heroAR || !gsSelectedLabel) {
      return;
    }

    const rect = detailViewer.getBoundingClientRect();

    const insideViewer =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;

    if (!insideViewer) return;

    if (!gsPointerStart) {
      gsIngredientNote.textContent =
        "3D click detected, but pointer start is missing.";
      return;
    }

    const distance = Math.hypot(
      event.clientX - gsPointerStart.x,
      event.clientY - gsPointerStart.y
    );

    gsPointerStart = null;

    if (distance > 12) return;

    if (!detailViewer.loaded) {
      gsIngredientNote.textContent =
        "3D model is not loaded.";
      return;
    }

    try {
      const point = detailViewer.positionAndNormalFromPoint(
        event.clientX - rect.left,
        event.clientY - rect.top
      );

      if (!point?.position || !point?.normal) {
        gsIngredientNote.textContent =
          "No 3D surface detected at this location.";
        return;
      }

      gsSavePosition(gsCurrentMeal, gsSelectedLabel, point);

      gsWaitingForPosition = false;

      gsShowPositionedLabel(gsSelectedLabel, {
        position: point.position.toString(),
        normal: point.normal.toString()
      });

      gsIngredientNote.textContent =
        "Label positioned successfully!";
    } catch (error) {
      console.error("3D positioning error:", error);

      gsIngredientNote.textContent =
        "3D positioning failed. Check the console.";
    }
  }, true);


  // ------------------------------------------
  // MAKE ALL MEAL CARDS OPEN DETAILS
  // ------------------------------------------

  // Event delegation keeps the existing
  // House Salad functionality and supports
  // future restaurant menus too.

  menuGrid.addEventListener(
    "click",
    event => {
      const card =
        event.target.closest(".meal-card");

      if (
        !card ||
        !menuGrid.contains(card)
      ) return;

      const name = card
        .querySelector(".meal-name")
        ?.textContent.trim();

      const meal =
        restaurants[state.restaurant].meals.find(
          item => item.name === name
        );

      if (!meal) return;

      event.preventDefault();
      event.stopPropagation();

      if (!event.target.closest("button")) {
        unlockAudio();
        playSound("click");
      }
      
      gsOpenMealDetail(meal);
    },
    true
  );

  menuGrid.addEventListener(
    "keydown",
    event => {
      if (
        event.key !== "Enter" &&
        event.key !== " "
      ) return;

      const card =
        event.target.closest(".meal-card");

      if (
        !card ||
        !menuGrid.contains(card)
      ) return;

      const name = card
        .querySelector(".meal-name")
        ?.textContent.trim();

      const meal =
        restaurants[state.restaurant].meals.find(
          item => item.name === name
        );

      if (!meal) return;

      event.preventDefault();

      unlockAudio();
playSound("click");

gsOpenMealDetail(meal);
    }
  );

  // Accessible meal cards.
  const gsMenuObserver =
    new MutationObserver(() => {
      menuGrid
        .querySelectorAll(".meal-card")
        .forEach(card => {
          if (card.dataset.gsDetailReady) return;

          card.dataset.gsDetailReady = "true";
          card.setAttribute("role", "button");
          card.setAttribute("tabindex", "0");

          const name = card
            .querySelector(".meal-name")
            ?.textContent.trim() || "meal";

          card.setAttribute(
            "aria-label",
            "View details for " + name
          );
        });
    });

  gsMenuObserver.observe(menuGrid, {
    childList: true,
    subtree: true
  });

  // ------------------------------------------
  // MODEL LOAD AND BACK NAVIGATION
  // ------------------------------------------

  detailViewer.addEventListener("load", () => {
    if (
      state.screen !== "dish" ||
      !gsCurrentMeal
    ) return;

    showDishStatus("");

    if (
      !gsCurrentMeal.heroAR &&
      gsSelectedLabel
    ) {
      const saved = gsGetSavedPosition(
        gsCurrentMeal,
        gsSelectedLabel
      );

      if (saved) {
        gsShowPositionedLabel(
          gsSelectedLabel,
          saved
        );
      }
    }
  });

  detailViewer.addEventListener("error", () => {
    if (
      state.screen === "dish" &&
      gsCurrentMeal
    ) {
      showDishStatus(
        gsCurrentMeal.name +
        ": 3D model could not load."
      );
    }
  });

  backToMenu.addEventListener("click", () => {
    gsCurrentMeal = null;
    gsHideMealHotspot();
  });

  // ==========================================
  // END ALL-MEAL DETAIL EXTENSION
  // ==========================================

  // Refresh ingredient buttons if Supabase finishes
  // loading while a meal detail view is already open.
  document.addEventListener(
    "grub-meal-db-loaded",
    () => {
      if (
        state.screen !== "dish" ||
        !gsCurrentMeal ||
        gsCurrentMeal.heroAR ||
        gsSelectedLabel
      ) {
        return;
      }

      const labels = window.GSMealDB?.getIngredients(
        restaurants[state.restaurant].name,
        gsCurrentMeal.name
      );

      if (!labels?.length) return;

      ingredientButtons.replaceChildren();

      labels.forEach(label => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "ingredient-button";
        button.textContent = label;
        button.setAttribute("aria-pressed", "false");

        button.addEventListener("click", () => {
          gsSelectMealIngredient(label, button);
        });

        ingredientButtons.appendChild(button);
      });
    }
  );


  // ==========================================
  // MOBILE INGREDIENT DETAILS (NO 3D LABELS)
  // ==========================================
  // Keep existing GLB models and rotation.
  // Show ingredient details underneath the 3D viewer.

  const gsInfoIntro = document.createElement("p");
  gsInfoIntro.className = "gs-food-info-intro";
  gsInfoIntro.textContent =
    "Select an ingredient to learn more about it.";
  ingredientButtons.before(gsInfoIntro);

  const gsInfoCard = document.createElement("section");
  gsInfoCard.id = "gsFoodIngredientInfo";
  gsInfoCard.setAttribute("aria-live", "polite");
  ingredientButtons.after(gsInfoCard);

  // Sample ingredient descriptions and CC0 photographs.
  // Other ingredients receive a neutral placeholder.
  const gsFoodFacts = {
    lettuce: {
      description:
        "A leafy vegetable with a mild flavour and crisp texture, commonly used as the base of salads.",
      photo:
        "https://commons.wikimedia.org/wiki/Special:FilePath/Green_Lettuce.jpg?width=260",
      emoji: "🥬",
      tags: ["Vegan", "Gluten-free", "Dairy-free", "Halal"]
    },
    tomato: {
      description:
        "A juicy fruit with a sweet-tart flavour, commonly used fresh in salads and sauces.",
      photo:
        "https://commons.wikimedia.org/wiki/Special:FilePath/Tomatoes.jpg?width=260",
      emoji: "🍅",
      tags: ["Vegan", "Gluten-free", "Dairy-free", "Halal"]
    },
    cucumber: {
      description:
        "A crisp, refreshing vegetable with a mild flavour and high water content.",
      photo:
        "https://commons.wikimedia.org/wiki/Special:FilePath/Chopped_Cucumber.jpg?width=260",
      emoji: "🥒",
      tags: ["Vegan", "Gluten-free", "Dairy-free", "Halal"]
    }
  };


  // ==========================================
  // ALL RESTAURANTS: MEAL + INGREDIENT GUIDES
  // ==========================================

  const gsPlainVegTags = [
    "Vegan", "Gluten-free", "Dairy-free", "Halal"
  ];

  const gsUnknownPrep =
    "These details describe the ingredient, not the finished dish. " +
    "Ask the restaurant about recipe changes and cross-contact.";

  const gsFact = (
    description,
    emoji,
    tags = [],
    caution = gsUnknownPrep
  ) => ({
    description,
    emoji,
    tags,
    caution
  });

  // Reusable ingredient information.
  // Unverified preparations receive no dietary certification.
  const gsExtraFacts = {
    "sweet potato": gsFact(
      "A naturally sweet root vegetable that can be roasted, steamed or mashed.",
      "🍠", gsPlainVegTags
    ),
    "potatoes": gsFact(
      "A starchy vegetable often roasted, boiled or fried.",
      "🥔", gsPlainVegTags
    ),
    "red rice": gsFact(
      "Whole-grain rice with a reddish bran layer and a nutty, chewy texture.",
      "🍚", gsPlainVegTags
    ),
    "black rice": gsFact(
      "Dark whole-grain rice with a subtly nutty flavour and a firm texture.",
      "🍚", gsPlainVegTags
    ),
    "basmati rice": gsFact(
      "A long-grain, aromatic rice that cooks up fluffy.",
      "🍚", gsPlainVegTags
    ),
    "rice": gsFact(
      "A versatile cereal grain served steamed, seasoned or as the base of a bowl.",
      "🍚", gsPlainVegTags
    ),
    "quinoa": gsFact(
      "A small edible seed cooked like a grain, with a slightly nutty taste.",
      "🌾", gsPlainVegTags
    ),
    "salmon": gsFact(
      "An oily fish with a rich flavour and tender flesh.",
      "🐟", [],
      "Contains fish. Marinades and sauces may add other allergens."
    ),
    "brussels sprouts": gsFact(
      "Small cabbage-family vegetables, often roasted or shaved into salads.",
      "🥬", gsPlainVegTags
    ),
    "pasta": gsFact(
      "A noodle-shaped food commonly made with wheat, sometimes with egg.",
      "🍝", [],
      "Often contains wheat/gluten; some varieties contain egg."
    ),
    "cheese": gsFact(
      "A savoury cheese or cheese-style component; it may be dairy-based or plant-based.",
      "🧀", [],
      "Confirm whether this is dairy cheese or a vegan alternative, plus any soy, nuts or other ingredients."
    ),
    "parmesan": gsFact(
      "A hard, savoury aged cheese usually made from cow's milk.",
      "🧀", [],
      "Contains milk. Crisps and toppings may include other ingredients."
    ),
    "pork belly": gsFact(
      "A rich cut of pork with layers of fat and meat, used in some ramen dishes.",
      "🥩", [],
      "Contains pork; not suitable for halal or vegetarian diets."
    ),
    "noodles": gsFact(
      "Long strips of dough commonly used in soups and stir-fries.",
      "🍜", [],
      "Often made with wheat, and sometimes egg. Confirm the noodle recipe."
    ),
    "broth": gsFact(
      "A seasoned liquid used as the base for soups and ramen.",
      "🍲", [],
      "May contain meat, fish, soy, wheat or other ingredients depending on the recipe."
    ),
    "shoyu-style broth": gsFact(
      "A soy-sauce-seasoned ramen broth with a savoury umami taste.",
      "🍜", [],
      "Shoyu commonly contains soy and sometimes wheat; the broth base may contain animal ingredients."
    ),
    "kelp dashi": gsFact(
      "A light, umami-rich stock based on kelp seaweed.",
      "🍲", [],
      "Some dashi recipes also contain fish; confirm the restaurant's preparation."
    ),
    "miso paste": gsFact(
      "A fermented seasoning usually made with soybeans, salt and koji.",
      "🥣", [],
      "Usually contains soy; some varieties contain barley or wheat."
    ),
    "miso": gsFact(
      "A fermented Japanese seasoning with a salty, savoury flavour.",
      "🥣", [],
      "Usually contains soy; other grains can be present."
    ),
    "tofu": gsFact(
      "A soft or firm food made from coagulated soy milk, often used as a protein source.",
      "◻️", [],
      "Contains soy. Marinades and seasonings may introduce wheat, sesame or other allergens."
    ),
    "miso tofu": gsFact(
      "Tofu coated or marinated with savoury miso seasoning.",
      "◻️", [],
      "Contains soy; check the miso and marinade for other allergens."
    ),
    "plant-based fish alternative": gsFact(
      "A meat-free fish-style substitute used for texture and flavour.",
      "🌿", [],
      "Exact product ingredients are unknown; check for soy, wheat and other allergens."
    ),
    "assam-style sauce": gsFact(
      "A tangy, spicy sauce associated with Southeast Asian assam-inspired dishes.",
      "🥣", [],
      "The restaurant's sauce formula is unverified."
    ),
    "plant-based chicken alternative": gsFact(
      "A plant-based substitute designed to resemble chicken.",
      "🌱", [],
      "Many substitutes contain soy or wheat. Confirm the exact product."
    ),
    "vegan chicken": gsFact(
      "A plant-based chicken-style protein used in vegan meals.",
      "🌱", [],
      "The specific product may contain soy, wheat or other allergens."
    ),
    "steak": gsFact(
      "A cut of beef, typically seared or grilled.",
      "🥩", [],
      "Not vegan or vegetarian. Sauces and seasonings may contain allergens."
    ),
    "roasted chicken": gsFact(
      "Chicken cooked with dry heat until browned.",
      "🍗", [],
      "Not vegan or vegetarian. Check marinade, cooking fat and halal sourcing."
    ),
    "mushrooms": gsFact(
      "Edible fungi that bring a savoury, umami flavour to meals.",
      "🍄", gsPlainVegTags
    ),
    "shiitake mushrooms": gsFact(
      "Savoury mushrooms known for a rich umami taste.",
      "🍄", gsPlainVegTags
    ),
    "enoki mushrooms": gsFact(
      "Thin, delicate mushrooms with a mild flavour and crunchy texture.",
      "🍄", gsPlainVegTags
    ),
    "shiitake truffle sauce": gsFact(
      "A mushroom-forward sauce with truffle-style flavour.",
      "🍄", [],
      "Sauce ingredients are not verified; check dairy, soy, wheat and other allergens."
    ),
    "avocado": gsFact(
      "A creamy green fruit rich in unsaturated fat.",
      "🥑", gsPlainVegTags
    ),
    "black beans": gsFact(
      "A mild, earthy legume frequently added to rice bowls and salads.",
      "🫘", gsPlainVegTags
    ),
    "beans": gsFact(
      "Protein- and fibre-rich legumes used in bowls, soups and sides.",
      "🫘", gsPlainVegTags
    ),
    "greens": gsFact(
      "Leafy vegetables used as a fresh base for salads and bowls.",
      "🥬", gsPlainVegTags
    ),
    "field greens": gsFact(
      "A blend of tender salad leaves, with varieties depending on the mix.",
      "🥬", gsPlainVegTags
    ),
    "caesar greens": gsFact(
      "Salad greens served with or intended for Caesar-style dressing.",
      "🥬", [],
      "Caesar dressing can contain egg, milk, fish or other allergens."
    ),
    "micro arugula": gsFact(
      "Young arugula leaves with a fresh, peppery flavour.",
      "🥬", gsPlainVegTags
    ),
    "alfalfa sprouts": gsFact(
      "Crisp, tender young shoots with a mild grassy taste.",
      "🌱", gsPlainVegTags
    ),
    "mixed vegetables": gsFact(
      "A mixture of vegetables that varies according to the recipe.",
      "🥕", [],
      "The specific vegetables, sauces and preparation are not confirmed."
    ),
    "vegetables": gsFact(
      "Plant foods used for colour, texture and flavour; the exact blend varies.",
      "🥦", [],
      "Check the individual vegetables and any added sauces or seasonings."
    ),
    "corn tortillas": gsFact(
      "Thin flatbreads traditionally made with nixtamalized corn.",
      "🌮", [],
      "Often made without wheat, but confirm the recipe and cooking equipment."
    ),
    "pico de gallo": gsFact(
      "A fresh salsa commonly made from diced tomato, onion, cilantro and lime.",
      "🍅", [],
      "The exact restaurant recipe is unverified."
    ),
    "fried plantain cups": gsFact(
      "Plantains formed into small cups and fried before filling.",
      "🍌", [],
      "Check frying oil, fillings and possible shared-fryer cross-contact."
    ),
    "plantain": gsFact(
      "A starchy banana relative often fried, baked or mashed.",
      "🍌", gsPlainVegTags
    ),
    "edamame": gsFact(
      "Young green soybeans, usually steamed or boiled in their pods.",
      "🫛", [],
      "Contains soy; seasonings may introduce other ingredients."
    ),
    "sea salt": gsFact(
      "Salt from evaporated seawater, used as seasoning.",
      "🧂", gsPlainVegTags
    ),
    "mango": gsFact(
      "A sweet, fragrant tropical fruit with orange-yellow flesh.",
      "🥭", gsPlainVegTags
    ),
    "veggie slaw": gsFact(
      "A shredded vegetable mix used for freshness and crunch.",
      "🥬", [],
      "Dressings may contain egg, soy, sesame or other ingredients."
    ),
    "wakame": gsFact(
      "An edible seaweed with a delicate, slightly briny flavour.",
      "🌿", gsPlainVegTags
    ),
    "spring onions": gsFact(
      "Tender green onions that add a gentle onion flavour.",
      "🧅", gsPlainVegTags
    ),
    "sesame oil": gsFact(
      "An aromatic oil pressed from sesame seeds.",
      "🫙", [],
      "Contains sesame."
    ),
    "sesame": gsFact(
      "A small seed used as a topping, paste or cooking oil.",
      "🌰", [],
      "Contains sesame, a major allergen."
    ),
    "toasted cayenne sauce": gsFact(
      "A spicy sauce with cayenne-style heat.",
      "🌶️", [],
      "Exact ingredients and allergens depend on the restaurant recipe."
    ),
    "charred broccoli": gsFact(
      "Broccoli cooked at high heat for browned edges and a tender centre.",
      "🥦", [],
      "Check oil, seasoning and cross-contact during preparation."
    ),
    "broccoli": gsFact(
      "A green cruciferous vegetable with tender florets and firm stems.",
      "🥦", gsPlainVegTags
    ),
    "falafel": gsFact(
      "Seasoned patties traditionally made from chickpeas or fava beans.",
      "🧆", [],
      "Recipe and frying equipment vary; check for wheat, sesame and cross-contact."
    ),
    "beet falafel": gsFact(
      "A beet-coloured version of a seasoned legume-based falafel.",
      "🧆", [],
      "Exact binding agents, seasoning and frying conditions are unverified."
    ),
    "beet hummus": gsFact(
      "A beet-flavoured spread inspired by chickpea hummus.",
      "🥣", [],
      "May contain sesame/tahini; confirm ingredients."
    ),
    "beets": gsFact(
      "Earthy root vegetables with a deep red-purple colour.",
      "🫜", gsPlainVegTags
    ),
    "lentils": gsFact(
      "Small edible legumes with an earthy flavour and a firm or soft texture.",
      "🫘", gsPlainVegTags
    ),
    "tahini": gsFact(
      "A smooth paste made from ground sesame seeds.",
      "🥣", [],
      "Contains sesame."
    ),
    "turmeric tahini": gsFact(
      "Sesame-based tahini sauce seasoned with turmeric.",
      "🥣", [],
      "Contains sesame; check other sauce ingredients."
    ),
    "pickled onions": gsFact(
      "Onions preserved in an acidic brine for a tangy crunch.",
      "🧅", [],
      "Check the brine and any added sweeteners or seasonings."
    ),
    "cabbage carrot slaw": gsFact(
      "A crunchy mixture of shredded cabbage and carrot.",
      "🥬", [],
      "Any dressing or sauce may introduce additional allergens."
    ),
    "miso dressing": gsFact(
      "A savoury dressing flavoured with fermented miso.",
      "🥣", [],
      "Often contains soy; may also contain wheat, sesame or other allergens."
    ),
    "super seeds": gsFact(
      "A mix of edible seeds added for texture and crunch.",
      "🌻", [],
      "Seed blend varies; confirm sesame and other possible allergens."
    ),
    "turmeric almonds": gsFact(
      "Almonds flavoured with turmeric seasoning.",
      "🌰", [],
      "Contains almonds, a tree nut."
    ),
    "parmesan crisps": gsFact(
      "Crisp savoury cheese pieces made with parmesan.",
      "🧀", [],
      "Contains milk; check other ingredients."
    ),
    "balsamic brussels sprouts": gsFact(
      "Brussels sprouts flavoured with balsamic seasoning.",
      "🥬", [],
      "Glaze and other seasonings are not independently verified."
    ),
    "lemon dressing": gsFact(
      "A citrusy dressing made with lemon and other seasonings.",
      "🍋", [],
      "Check added oils, sweeteners and allergens in the restaurant's recipe."
    ),
    "chimichurri": gsFact(
      "A herb-forward green sauce often made with parsley, garlic, vinegar and oil.",
      "🌿", [],
      "Exact restaurant recipe may differ."
    ),
    "caesar dressing": gsFact(
      "A creamy, savoury dressing used with Caesar-style salads.",
      "🥣", [],
      "Traditional versions may contain fish, egg and milk."
    ),
    "steamed vegetables": gsFact(
      "Vegetables cooked gently with steam rather than frying.",
      "🥦", [],
      "Check added butter, sauces or seasonings."
    ),
    "sauce": gsFact(
      "A prepared condiment or cooking liquid used for flavour.",
      "🥣", [],
      "Recipe unavailable; do not assume it is allergen-free."
    ),
    "dressing": gsFact(
      "A sauce added to salads and bowls for flavour and moisture.",
      "🥣", [],
      "Recipe unavailable; may contain allergens."
    ),
    "alfalfa": gsFact(
      "Tender young sprouts with a mild, fresh taste.",
      "🌱", gsPlainVegTags
    )
  };

  // Register plural and singular ingredient names.
  for (const [name, facts] of Object.entries(gsExtraFacts)) {
    gsFoodFacts[name] = facts;

    if (name.endsWith("s")) {
      gsFoodFacts[name.slice(0, -1)] = facts;
    }
  }

  // ==========================================
  // MEAL INFORMATION: ALL FIVE RESTAURANTS
  // ==========================================
  // Existing Supabase data takes precedence.
  // These are ingredient highlights, not complete
  // allergen declarations for finished meals.

  const gsMealGuides = {
    "House Salad": [
      "A fresh salad built around greens and crisp vegetables.",
      ["Lettuce", "Tomatoes", "Cucumbers"]
    ],
    "Sweet Potato & Red Rice Bowl": [
      "A grain bowl pairing sweet potato with red rice.",
      ["Sweet potato", "Red rice"]
    ],
    "Salmon & Brussels Sprouts": [
      "A fish-and-vegetable plate featuring salmon and Brussels sprouts.",
      ["Salmon", "Brussels sprouts"]
    ],
    "Mac and Cheese": [
      "A pasta dish with a creamy cheese or cheese-style sauce.",
      ["Pasta", "Cheese"]
    ],
    "Pork Belly Tonkotsu Ramen": [
      "A ramen bowl with pork belly, noodles and a rich broth.",
      ["Pork belly", "Noodles", "Broth"]
    ],
    "Shoyu Ramen": [
      "Ramen featuring noodles in a soy-seasoned broth.",
      ["Noodles", "Shoyu-style broth"]
    ],
    "Vegan Assam Fish Head": [
      "A plant-based take on an assam-style fish dish.",
      ["Plant-based fish alternative", "Assam-style sauce"]
    ],
    "Vegan Hainanese Chicken Rice": [
      "A plant-based version of a chicken-and-rice dish.",
      ["Plant-based chicken alternative", "Rice"]
    ],
    "Mighty Mushroom": [
      "A Beyond Sushi roll combining black rice, mushrooms and tofu.",
      [
        "Black rice",
        "Shiitake mushrooms",
        "Enoki mushrooms",
        "Tofu",
        "Micro arugula",
        "Shiitake truffle sauce"
      ]
    ],
    "Spicy Mang": [
      "A fruity, spicy Beyond Sushi roll with mango and black rice.",
      [
        "Black rice",
        "Avocado",
        "Mango",
        "Cucumbers",
        "Veggie slaw",
        "Toasted cayenne sauce"
      ]
    ],
    "Miso Soup": [
      "A light, savoury soup with miso and seaweed-based stock.",
      [
        "Kelp dashi",
        "Miso paste",
        "Wakame",
        "Tofu",
        "Sesame oil",
        "Spring onions"
      ]
    ],
    "Steamed Edamame": [
      "Steamed young soybeans seasoned with salt.",
      ["Edamame", "Sea salt"]
    ],
    "Sweet Tree": [
      "A Beyond Sushi roll with black rice, avocado and sweet potato.",
      [
        "Black rice",
        "Avocado",
        "Sweet potato",
        "Alfalfa sprouts",
        "Toasted cayenne sauce"
      ]
    ],
    "Autumn Salmon Caesar Bowl": [
      "A bowl with salmon, Caesar-style greens and vegetables.",
      [
        "Salmon",
        "Caesar greens",
        "Balsamic Brussels sprouts",
        "Sweet potato",
        "Parmesan crisps"
      ]
    ],
    "Steak & Brussels Bowl": [
      "A steak-and-grain bowl with Brussels sprouts and greens.",
      [
        "Steak",
        "Quinoa",
        "Field greens",
        "Balsamic Brussels sprouts",
        "Sweet potato",
        "Pickled onions",
        "Lemon dressing",
        "Chimichurri"
      ]
    ],
    "Miso Tofu Salad": [
      "A savoury tofu salad with greens, vegetables and miso dressing.",
      [
        "Miso tofu",
        "Field greens",
        "Cabbage carrot slaw",
        "Charred broccoli",
        "Miso dressing",
        "Super seeds"
      ]
    ],
    "Beet Falafel Bowl": [
      "A grain-and-vegetable bowl featuring beet falafel and tahini.",
      [
        "Beet falafel",
        "Basmati rice",
        "Beets",
        "Lentils",
        "Charred broccoli",
        "Beet hummus",
        "Turmeric tahini",
        "Pickled onions"
      ]
    ],
    "Whole 30 Bowl": [
      "A bowl of roasted chicken, greens and vegetables.",
      [
        "Roasted chicken",
        "Field greens",
        "Sweet potato",
        "Charred broccoli",
        "Turmeric almonds"
      ]
    ],
    "Avocado Quinoa Platter": [
      "A plant-focused platter built around avocado and quinoa.",
      [
        "Quinoa",
        "Avocado",
        "Tomatoes",
        "Cucumbers",
        "Black beans",
        "Greens"
      ]
    ],
    "Vegan Vegetables Tacos": [
      "Vegetable tacos with corn tortillas and fresh salsa.",
      [
        "Mixed vegetables",
        "Corn tortillas",
        "Pico de gallo"
      ]
    ],
    "Vegetables Mofonguitos": [
      "Small plantain cups served with vegetables.",
      [
        "Fried plantain cups",
        "Vegetables"
      ]
    ],
    "Tofu Vegetables Stir Fry": [
      "A stir-fry with tofu and vegetables; sauce details are unverified.",
      [
        "Tofu",
        "Vegetables"
      ]
    ],
    "Vegan Chicken Quinoa Platter": [
      "A quinoa platter served with vegan chicken-style protein.",
      [
        "Quinoa",
        "Black beans",
        "Tomatoes",
        "Vegan chicken",
        "Greens"
      ]
    ]
  };

  // ==========================================
  // SHOW MEAL DESCRIPTION IN INGREDIENTS PANEL
  // ==========================================

  const gsMealSummary = document.createElement("p");
  gsMealSummary.className = "gs-meal-summary";

  gsInfoIntro.before(gsMealSummary);

  const gsSummaryStyle = document.createElement("style");

  gsSummaryStyle.textContent = `
    #screen-dish .gs-meal-summary {
      margin: 0 0 12px;
      font-size: 14px;
      line-height: 1.45;
      color: #454545;
    }
  `;

  document.head.appendChild(gsSummaryStyle);

  function gsUpdateMealSummary() {
    const mealName = dishName.textContent.trim();
    const info = gsMealGuides[mealName];

    gsMealSummary.textContent = info
      ? info[0] +
        " Ingredient details below are informative, not an allergy-safety guarantee."
      : "Ingredient details are based on available menu data. Ask the restaurant to confirm the full recipe.";
  }

  new MutationObserver(() => gsUpdateMealSummary()).observe(
    dishName,
    {
      childList: true,
      characterData: true,
      subtree: true
    }
  );

  gsUpdateMealSummary();

  // ==========================================
  // DISPLAY DETAILS FOR EVERY INGREDIENT
  // ==========================================

  const gsBaseIngredientInfo = gsShowIngredientInformation;

  gsShowIngredientInformation = function(button) {
    const label = button.textContent.trim();
    const low = label.toLowerCase();

    const key = low === "tomatoes"
      ? "tomato"
      : low.endsWith("s")
        ? low.slice(0, -1)
        : low;

    if (!gsFoodFacts[key]) {
      // Match longer menu labels such as "Grilled Salmon"
      // to known ingredients such as "salmon".
      const found = Object.keys(gsExtraFacts)
        .sort((a, b) => b.length - a.length)
        .find(term => low.includes(term));

      if (found) {
        gsFoodFacts[key] = gsExtraFacts[found];
      } else {
        const prepared =
          /sauce|dressing|glaze|marinade|seasoning|broth|mix|unverified/i
            .test(label);

        gsFoodFacts[key] = gsFact(
          prepared
            ? `${label} is a prepared component of this dish. Its exact recipe may vary.`
            : `${label} is listed as an ingredient for this dish. Preparation and sourcing can vary.`,
          prepared ? "🥣" : "🍽️",
          [],
          "The exact ingredient composition and allergen status have not been verified."
        );
      }
    }

    gsBaseIngredientInfo(button);

    // No green checks for ingredients whose dietary
    // characteristics have not been verified.
    const shownTags = gsInfoCard.querySelector(
      ".gs-food-badges"
    );

    if (
      shownTags &&
      !(gsFoodFacts[key]?.tags || []).length
    ) {
      const neutral = document.createElement("span");
      neutral.className = "gs-food-badge";
      neutral.textContent =
        "Dietary status: check ingredients";
      neutral.style.color = "#6b5963";
      shownTags.appendChild(neutral);
    }

    const note = gsInfoCard.querySelector(
      ".gs-food-caution"
    );

    if (note && gsFoodFacts[key]?.caution) {
      note.textContent = gsFoodFacts[key].caution;
    }
  };

  // ==========================================
  // ENSURE EVERY MEAL HAS INGREDIENT BUTTONS
  // ==========================================

  const gsOriginalOpenMealDetail = gsOpenMealDetail;

  gsOpenMealDetail = function(meal) {
    gsOriginalOpenMealDetail(meal);

    if (!meal) return;

    const restaurant =
      restaurants[state.restaurant]?.name || "";

    let databaseLabels = [];

    try {
      databaseLabels =
        window.GSMealDB?.getIngredients(
          restaurant,
          meal.name
        ) || [];
    } catch (error) {
      console.warn(
        "Ingredient database unavailable:",
        error
      );
    }

    // Use ingredient names already stored on each meal.
    const fromMeal = (meal.ingredients || [])
      .map(item =>
        typeof item === "string"
          ? item
          : item.name
      )
      .filter(Boolean)
      .filter(label => !/unverified/i.test(label));

    const fromButtons = [
      ...ingredientButtons.querySelectorAll(
        "button.ingredient-button"
      )
    ].map(button => button.textContent.trim());

    const fallback =
      gsMealGuides[meal.name]?.[1] || [];

    // Priority:
    // 1. Supabase
    // 2. Meal's existing ingredient data
    // 3. Existing buttons
    // 4. Menu-based fallback
    const names = databaseLabels.length
      ? databaseLabels
      : fromMeal.length
        ? fromMeal
        : fromButtons.length
          ? fromButtons
          : fallback;

    if (
      names.length &&
      JSON.stringify(names) !== JSON.stringify(fromButtons)
    ) {
      ingredientButtons.replaceChildren();

      [...new Set(names)].forEach(name => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "ingredient-button";
        button.textContent = name;

        button.setAttribute(
          "aria-pressed",
          "false"
        );

        ingredientButtons.appendChild(button);
      });
    }

    gsUpdateMealSummary();
  };

  // ==========================================
  // PATCH: ensure every ingredient has info +
  // real square images instead of emoji only
  // Paste ABOVE: const gsFoodStyle = document.createElement("style");
  // ==========================================

  const gsIngredientPhotoMap = {
    lettuce: "https://commons.wikimedia.org/wiki/Special:FilePath/Green_Lettuce.jpg?width=260",
    tomato: "https://commons.wikimedia.org/wiki/Special:FilePath/Tomatoes.jpg?width=260",
    cucumber: "https://commons.wikimedia.org/wiki/Special:FilePath/Chopped_Cucumber.jpg?width=260",

    pasta: "https://commons.wikimedia.org/wiki/Special:FilePath/Fusilli_pasta.jpg?width=260",    cheese: "https://commons.wikimedia.org/wiki/Special:FilePath/Cheese_platter.jpg?width=260",
    "sweet potato": "https://commons.wikimedia.org/wiki/Special:FilePath/Sweet_potatoes.jpg?width=260",
    "red rice": "https://commons.wikimedia.org/wiki/Special:FilePath/Red_rice.jpg?width=260",
    rice: "https://commons.wikimedia.org/wiki/Special:FilePath/Cooked_rice.jpg?width=260",
    "black rice": "https://commons.wikimedia.org/wiki/Special:FilePath/Black_rice.jpg?width=260",
    "basmati rice": "https://commons.wikimedia.org/wiki/Special:FilePath/Basmati_rice.jpg?width=260",
    quinoa: "https://commons.wikimedia.org/wiki/Special:FilePath/Quinoa.jpg?width=260",

    salmon: "https://commons.wikimedia.org/wiki/Special:FilePath/Salmon.jpg?width=260",
    steak: "https://commons.wikimedia.org/wiki/Special:FilePath/Steak_frites.jpg?width=260",
    "roasted chicken": "https://commons.wikimedia.org/wiki/Special:FilePath/Roast_chicken.jpg?width=260",
    "vegan chicken": "https://commons.wikimedia.org/wiki/Special:FilePath/Seitan.jpg?width=260",
    "plant-based chicken alternative": "https://commons.wikimedia.org/wiki/Special:FilePath/Seitan.jpg?width=260",
    "plant-based fish alternative": "https://commons.wikimedia.org/wiki/Special:FilePath/Tofu_2.jpg?width=260",
    tofu: "https://commons.wikimedia.org/wiki/Special:FilePath/Tofu_2.jpg?width=260",
    "miso tofu": "https://commons.wikimedia.org/wiki/Special:FilePath/Tofu_2.jpg?width=260",
    "pork belly": "https://commons.wikimedia.org/wiki/Special:FilePath/Pork_belly.jpg?width=260",

    mushrooms: "https://commons.wikimedia.org/wiki/Special:FilePath/Mushrooms.jpg?width=260",
    "shiitake mushrooms": "https://commons.wikimedia.org/wiki/Special:FilePath/Shiitakegrowing.jpg?width=260",
    "enoki mushrooms": "https://commons.wikimedia.org/wiki/Special:FilePath/Flammulina_velutipes_20101113.jpg?width=260",

    avocado: "https://commons.wikimedia.org/wiki/Special:FilePath/Avocado.jpg?width=260",
    mango: "https://commons.wikimedia.org/wiki/Special:FilePath/Mangoes_pic.jpg?width=260",
    "black beans": "https://commons.wikimedia.org/wiki/Special:FilePath/Black_beans.jpg?width=260",
    beans: "https://commons.wikimedia.org/wiki/Special:FilePath/Black_beans.jpg?width=260",
    lentils: "https://commons.wikimedia.org/wiki/Special:FilePath/Lentils.jpg?width=260",
    edamame: "https://commons.wikimedia.org/wiki/Special:FilePath/Edamame_by_Zesmerelda_in_Chicago.jpg?width=260",

    greens: "https://commons.wikimedia.org/wiki/Special:FilePath/Leaf_vegetables.jpg?width=260",
    "field greens": "https://commons.wikimedia.org/wiki/Special:FilePath/Leaf_vegetables.jpg?width=260",
    "caesar greens": "https://commons.wikimedia.org/wiki/Special:FilePath/Romaine_lettuce.jpg?width=260",
    "micro arugula": "https://commons.wikimedia.org/wiki/Special:FilePath/Eruca_sativa.jpg?width=260",
    "alfalfa sprouts": "https://commons.wikimedia.org/wiki/Special:FilePath/Alfalfa_sprouts.jpg?width=260",
    "veggie slaw": "https://commons.wikimedia.org/wiki/Special:FilePath/Coleslaw.jpg?width=260",
    "cabbage carrot slaw": "https://commons.wikimedia.org/wiki/Special:FilePath/Coleslaw.jpg?width=260",

    broccoli: "https://commons.wikimedia.org/wiki/Special:FilePath/Broccoli_and_cross_section_edit.jpg?width=260",
    "charred broccoli": "https://commons.wikimedia.org/wiki/Special:FilePath/Broccoli_and_cross_section_edit.jpg?width=260",
    "brussels sprouts": "https://commons.wikimedia.org/wiki/Special:FilePath/Brussels_sprouts.jpg?width=260",
    vegetables: "https://commons.wikimedia.org/wiki/Special:FilePath/Vegetables.jpg?width=260",
    "mixed vegetables": "https://commons.wikimedia.org/wiki/Special:FilePath/Vegetables.jpg?width=260",

    "corn tortillas": "https://commons.wikimedia.org/wiki/Special:FilePath/Corn_tortillas.jpg?width=260",
    "pico de gallo": "https://commons.wikimedia.org/wiki/Special:FilePath/Pico_de_gallo.jpg?width=260",
    "fried plantain cups": "https://commons.wikimedia.org/wiki/Special:FilePath/Fried_plantains.jpg?width=260",
    plantain: "https://commons.wikimedia.org/wiki/Special:FilePath/Plantain_banana.jpg?width=260",

    noodles: "https://commons.wikimedia.org/wiki/Special:FilePath/Soba.jpg?width=260",
    broth: "https://commons.wikimedia.org/wiki/Special:FilePath/Broth.jpg?width=260",
    "shoyu-style broth": "https://commons.wikimedia.org/wiki/Special:FilePath/Ramen_bowl.jpg?width=260",
    "kelp dashi": "https://commons.wikimedia.org/wiki/Special:FilePath/Kombu.jpg?width=260",
    "miso paste": "https://commons.wikimedia.org/wiki/Special:FilePath/Miso.jpg?width=260",
    miso: "https://commons.wikimedia.org/wiki/Special:FilePath/Miso.jpg?width=260",
    wakame: "https://commons.wikimedia.org/wiki/Special:FilePath/Wakame.jpg?width=260",
    "spring onions": "https://commons.wikimedia.org/wiki/Special:FilePath/Spring_onions.jpg?width=260",

    "sesame oil": "https://commons.wikimedia.org/wiki/Special:FilePath/Sesame_oil.jpg?width=260",
    sesame: "https://commons.wikimedia.org/wiki/Special:FilePath/Sesame_seed.jpg?width=260",
    "sea salt": "https://commons.wikimedia.org/wiki/Special:FilePath/Sea_salt.jpg?width=260",

    "toasted cayenne sauce": "https://commons.wikimedia.org/wiki/Special:FilePath/Hot_sauce.jpg?width=260",
    "assam-style sauce": "https://commons.wikimedia.org/wiki/Special:FilePath/Hot_sauce.jpg?width=260",
    "shiitake truffle sauce": "https://commons.wikimedia.org/wiki/Special:FilePath/Truffle_oil.jpg?width=260",
    "miso dressing": "https://commons.wikimedia.org/wiki/Special:FilePath/Salad_dressing.jpg?width=260",
    dressing: "https://commons.wikimedia.org/wiki/Special:FilePath/Salad_dressing.jpg?width=260",
    sauce: "https://commons.wikimedia.org/wiki/Special:FilePath/Salad_dressing.jpg?width=260",
    "lemon dressing": "https://commons.wikimedia.org/wiki/Special:FilePath/Lemon.jpg?width=260",
    chimichurri: "https://commons.wikimedia.org/wiki/Special:FilePath/Chimichurri.jpg?width=260",
    "caesar dressing": "https://commons.wikimedia.org/wiki/Special:FilePath/Salad_dressing.jpg?width=260",

    "beet falafel": "https://commons.wikimedia.org/wiki/Special:FilePath/Falafel.jpg?width=260",
    falafel: "https://commons.wikimedia.org/wiki/Special:FilePath/Falafel.jpg?width=260",
    "beet hummus": "https://commons.wikimedia.org/wiki/Special:FilePath/Hummus.jpg?width=260",
    beets: "https://commons.wikimedia.org/wiki/Special:FilePath/Beets-Bundle.jpg?width=260",
    tahini: "https://commons.wikimedia.org/wiki/Special:FilePath/Tahini_sauce.jpg?width=260",
    "turmeric tahini": "https://commons.wikimedia.org/wiki/Special:FilePath/Tahini_sauce.jpg?width=260",
    "pickled onions": "https://commons.wikimedia.org/wiki/Special:FilePath/Pickled_red_onions.jpg?width=260",
    "super seeds": "https://commons.wikimedia.org/wiki/Special:FilePath/Pumpkin_and_sunflower_seeds.jpg?width=260",
    "turmeric almonds": "https://commons.wikimedia.org/wiki/Special:FilePath/Almonds.jpg?width=260",
    "parmesan crisps": "https://commons.wikimedia.org/wiki/Special:FilePath/Parmesan.jpg?width=260"
  };

 
  // GRUB SCRUB: ADDITIONAL INGREDIENT PHOTOGRAPHS
  // Exact ingredient names, not generic photo guesses.

  const gsCommonsPhoto = filename =>
    "https://commons.wikimedia.org/wiki/Special:FilePath/" +
    encodeURIComponent(filename) + "?width=260";

  Object.assign(gsIngredientPhotoMap, {
    basil: gsCommonsPhoto("Basilikum-Blätter.jpg"),
    "buffalo mozzarella": gsCommonsPhoto("Buffalo Mozzarella.jpg"),
    capers: gsCommonsPhoto("Pickled capers.jpg"),
    "caramel sauce": gsCommonsPhoto("Caramel Sauce - Caramel Syrup.jpg"),
    cilantro: gsCommonsPhoto("Coriander leaves.jpg"),
    "fresh parsley": gsCommonsPhoto("Fresh Parsley leaves.jpg"),
    "red cabbage": gsCommonsPhoto("Red cabbage cutting.jpg"),
    radish: gsCommonsPhoto("Radishes.jpg"),
    "green peppers": gsCommonsPhoto("Chopped Green Bell Pepper.jpg"),
    cheddar: gsCommonsPhoto("White cheddar cheese.jpg"),
    "tomato sauce": gsCommonsPhoto("Tomato sauce 2021 P01.jpg"),
    "marinara sauce": gsCommonsPhoto("Marinara sos.jpg"),
    "olive oil": gsCommonsPhoto("Extra Virgin Olive Oil.jpg"),
    "extra virgin olive oil": gsCommonsPhoto("Extra Virgin Olive Oil.jpg"),
    banana: gsCommonsPhoto("Peeled Banana.jpg"),
    sugar: gsCommonsPhoto("Sugar White.jpg"),
    "cream cheese": gsCommonsPhoto("Creamcheesejf.JPG"),
    "rye bread": gsCommonsPhoto("Rye bread.JPG"),
    "swiss cheese": gsCommonsPhoto("NCI swiss cheese.jpg"),
    "vanilla ice cream": gsCommonsPhoto("VanillaIceCream.jpg"),
    "grilled octopus": gsCommonsPhoto("Grilled octopus.jpg"),
    "red onions": gsCommonsPhoto("Red onions.jpg"),
    "shredded carrots": gsCommonsPhoto("Shredded carrots.jpg"),
    "mesclun greens": gsCommonsPhoto("Mesclun mix.png"),
    "hot peppers": gsCommonsPhoto("Hot peppers 01.jpg"),
    seitan: gsCommonsPhoto("Seitan slices 1.jpg"),
    potatoes: gsCommonsPhoto("Potato Vegetable.JPG"),
    "white wine": gsCommonsPhoto("Glass of white wine.jpg"),
    "nacho chips": gsCommonsPhoto("Tortilla chips.JPG")
  });
 
  function gsNormalizeFoodKey(label) {
    const low = label.toLowerCase().trim();
    if (low === "tomatoes") return "tomato";
    if (low === "cucumbers") return "cucumber";
    if (low.endsWith("s")) return low.slice(0, -1);
    return low;
  }


  // Use curated ingredient photos, never unrelated guesses.
  function gsGuessIngredientPhoto(label) {
    const key = String(label || "")
      .toLowerCase()
      .replace(/\([^)]*\)/g, "")
      .replace(/\s+/g, " ")
      .trim();

    const verified = {

      bacon: "CookedBacon.jpg",
      "blue cheese": "Amablu_cheese.jpg",

"pizza crust": "Pizza_dough_recipe.jpg",

      "brussels sprouts": "Brussels_Sprouts.jpg",
      "balsamic brussels sprouts": "Brussels_Sprouts.jpg",
      "corned beef": "Corned_beef.jpg",
      "grilled chicken breast": "Pan_grilled_chicken_Breast.jpg",
      "roasted corn": "Roasted_Corn.jpg",
      "onion": "Onion.jpg",
      "onions": "Onion.jpg",
      "walnuts": "Walnuts.jpg",
      "peanut butter": "Peanut_butter.jpeg",
      "garlic": "Garlic.jpg",
      "penne pasta": "Penne_pasta.jpg",
      "red peppers": "Red_Peppers.jpg",
      "egg": "Image_of_eggs.jpg",
      "eggs": "Image_of_eggs.jpg"
    };

    if (verified[key]) {
      return "https://commons.wikimedia.org/wiki/Special:FilePath/" +
        verified[key] + "?width=260";
    }

    const misleading = new Set([
      "plant-based fish alternative",
      "vegan chicken",
      "plant-based chicken alternative",
      "shiitake truffle sauce",
      "lemon dressing",
      "beet falafel",
      "beet hummus",
      "shoyu-style broth"
    ]);

    if (misleading.has(key)) return null;

    const aliases = {
      tomatoes: "tomato",
      cucumbers: "cucumber",
      "assorted lettuces": "lettuce",
      "marinated red onions": "pickled onions",
      "mixed mesclun greens": "greens"
    };

    return gsIngredientPhotoMap[aliases[key] || key] || null;
  }

  function gsBuildFallbackFact(label) {
    const low = label.toLowerCase();

    if (low.includes("sauce")) {
      return {
        description: `${label} is a sauce or flavouring component used in this dish.`,
        emoji: "🥣",
        tags: [],
        caution: "Exact recipe and allergen content can vary. Confirm with the restaurant."
      };
    }

    if (low.includes("dressing")) {
      return {
        description: `${label} is a dressing used to add flavour and moisture to the dish.`,
        emoji: "🥣",
        tags: [],
        caution: "Dressings can contain oil, soy, sesame, dairy, egg, or other allergens. Confirm with the restaurant."
      };
    }

    if (low.includes("broth")) {
      return {
        description: `${label} is the liquid base of this dish.`,
        emoji: "🍲",
        tags: [],
        caution: "Broths may contain soy, wheat, fish, meat, or other allergens depending on preparation."
      };
    }

    return {
      description: `${label} is listed as an ingredient for this dish.`,
      emoji: "🍽️",
      tags: [],
      caution: "Ingredient details are informational only. Confirm the exact recipe and allergens with the restaurant."
    };
  }

  function gsEnsureFoodFactForLabel(label) {
    const key = gsNormalizeFoodKey(label);

    if (!gsFoodFacts[key]) {
      const fact = gsBuildFallbackFact(label);
      fact.photo = gsGuessIngredientPhoto(label);
      gsFoodFacts[key] = fact;
      return;
    }

    if (!gsFoodFacts[key].description) {
      gsFoodFacts[key].description = `${label} is listed as an ingredient for this dish.`;
    }

    if (!gsFoodFacts[key].caution) {
      gsFoodFacts[key].caution = "Ingredient details are informational only. Confirm the exact recipe and allergens with the restaurant.";
    }

    if (!gsFoodFacts[key].photo) {
      gsFoodFacts[key].photo = gsGuessIngredientPhoto(label);
    }
  }

  // Make sure existing known ingredients all have photos too
  Object.keys(gsFoodFacts).forEach((key) => {
    if (!gsFoodFacts[key].photo) {
      gsFoodFacts[key].photo = gsGuessIngredientPhoto(key);
    }
    if (!gsFoodFacts[key].caution) {
      gsFoodFacts[key].caution = "Ingredient details are informational only. Confirm the exact recipe and allergens with the restaurant.";
    }
  });

  // Preload ingredient facts for every fallback ingredient in all meals
  Object.values(gsMealGuides).forEach((entry) => {
    const ingredientList = entry[1] || [];
    ingredientList.forEach(gsEnsureFoodFactForLabel);
  });

  // Wrap your current ingredient info function so every clicked ingredient
  // always has description + caution + real image
  const gsShowIngredientInformationWithPhotos = gsShowIngredientInformation;
  gsShowIngredientInformation = function(button) {
    if (!button) return;
    gsEnsureFoodFactForLabel(button.textContent.trim());
    gsShowIngredientInformationWithPhotos(button);
  };

  // Wrap your current meal detail opener so any ingredient buttons created
  // for a meal also get real-image info automatically
  const gsOpenMealDetailWithPhotos = gsOpenMealDetail;
  gsOpenMealDetail = function(meal) {
    gsOpenMealDetailWithPhotos(meal);

    const buttons = [
      ...ingredientButtons.querySelectorAll("button.ingredient-button")
    ];

    buttons.forEach((button) => {
      gsEnsureFoodFactForLabel(button.textContent.trim());
    });

    if (buttons.length) {
      gsShowIngredientInformation(buttons[0]);
    } else {
      gsInfoCard.textContent = "Ingredient details are not available for this meal yet.";
    }
  };

  const gsFoodStyle = document.createElement("style");
  gsFoodStyle.id = "gsFoodIngredientInfoStyles";

  gsFoodStyle.textContent = `
    /* Hide floating labels, not the 3D model. */
    #screen-dish #ingredientHotspot,
    #screen-dish #hotspotLabel {
      display: none !important;
    }

    /* Main ingredients card */
    #screen-dish .ingredients-panel {
      margin: 16px 12px 24px !important;
      padding: 18px !important;
      width: auto !important;
      max-width: none !important;
      box-sizing: border-box !important;
      border: 1px solid #bdbdbd !important;
      border-radius: 22px !important;
      background: #ffffff !important;
    }

    #screen-dish .ingredients-panel h3 {
      font-size: 23px !important;
      margin: 0 0 10px !important;
    }

    #screen-dish .gs-food-info-intro {
      color: #595959;
      font-size: 14px;
      line-height: 1.45;
      margin: 0 0 16px;
    }

    /* Hide old hotspot instructions */
    #screen-dish .gs-ingredient-note {
      display: none !important;
    }

    /* Ingredient selection buttons */
    #screen-dish #ingredientButtons {
      display: flex !important;
      flex-wrap: wrap !important;
      gap: 10px !important;
      margin-bottom: 21px !important;
    }

    #screen-dish #ingredientButtons .ingredient-button {
      padding: 11px 13px !important;
      min-height: 44px !important;
      border: 2px solid #591536 !important;
      border-radius: 4px !important;
      background: #591536 !important;
      color: #ffffff !important;
      font-size: 13px !important;
      font-weight: 500 !important;
      line-height: 1.2 !important;
      white-space: normal !important;
    }

    #screen-dish #ingredientButtons .ingredient-button.active {
      background: #8b315d !important;
      outline: 2px solid #591536 !important;
      outline-offset: 3px !important;
    }

    /* Ingredient photograph and description */
    #gsFoodIngredientInfo .gs-food-selected {
      display: grid;
      grid-template-columns: 88px minmax(0, 1fr);
      align-items: start;
      gap: 14px;
      margin-bottom: 20px;
    }

    #gsFoodIngredientInfo .gs-food-photo {
      display: grid;
      place-items: center;
      width: 88px;
      height: 90px;
      border-radius: 16px;
      overflow: hidden;
      border: 1px solid #eeeeee;
      background: #f7f7f7;
      font-size: 48px;
    }

    #gsFoodIngredientInfo .gs-food-photo img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    #gsFoodIngredientInfo .gs-food-name {
      color: #591536;
      font-weight: 700;
      font-size: 18px;
      margin: 2px 0 6px;
    }

    #gsFoodIngredientInfo .gs-food-description {
      color: #303030;
      font-size: 13px;
      line-height: 1.5;
      margin: 0;
    }

    /* Divider */
    #gsFoodIngredientInfo .gs-food-divider {
      height: 1px;
      background: #d5d5d5;
      margin: 4px 0 18px;
    }

    /* Dietary information */
    #gsFoodIngredientInfo .gs-food-diet-title {
      font-size: 17px;
      font-weight: 600;
      margin: 0 0 14px;
    }

    #gsFoodIngredientInfo .gs-food-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 12px;
      margin-bottom: 16px;
    }

    #gsFoodIngredientInfo .gs-food-badge {
      color: #303030;
      font-size: 13px;
      white-space: nowrap;
    }

    #gsFoodIngredientInfo .gs-food-check {
      color: #168145;
      font-weight: 700;
      margin-right: 4px;
    }

    #gsFoodIngredientInfo .gs-food-caution {
      margin: 0;
      color: #747474;
      font-size: 12px;
      line-height: 1.45;
    }

    /* Small mobile screens */
    @media (max-width: 360px) {
      #screen-dish .ingredients-panel {
        padding: 14px !important;
      }

      #gsFoodIngredientInfo .gs-food-selected {
        grid-template-columns: 72px minmax(0, 1fr);
        gap: 11px;
      }

      #gsFoodIngredientInfo .gs-food-photo {
        width: 72px;
        height: 78px;
      }
    }
  `;

  document.head.appendChild(gsFoodStyle);

  function gsShowIngredientInformation(button) {
    const name = button.textContent.trim();
    const rawKey = name.toLowerCase();

    const key = rawKey === "tomatoes"
      ? "tomato"
      : rawKey.endsWith("s")
        ? rawKey.slice(0, -1)
        : rawKey;

    const data = gsFoodFacts[key];

    gsInfoCard.replaceChildren();

    // Highlight selected ingredient.
    ingredientButtons
      .querySelectorAll("button.ingredient-button")
      .forEach(item => {
        const chosen = item === button;

        item.classList.toggle("active", chosen);
        item.setAttribute(
          "aria-pressed",
          String(chosen)
        );
      });

    // Photograph + description layout.
    const selected = document.createElement("div");
    selected.className = "gs-food-selected";

    const photo = document.createElement("div");
    photo.className = "gs-food-photo";
    photo.textContent = data?.emoji || "🍽️";

    if (data?.photo) {
      photo.textContent = "";

      const img = document.createElement("img");
      img.src = data.photo;
      img.alt = name;
      img.loading = "lazy";

      img.onerror = () => {
        img.remove();
        photo.textContent = data.emoji;
      };

      photo.appendChild(img);
    }

    const copy = document.createElement("div");

    const heading = document.createElement("h4");
    heading.className = "gs-food-name";
    heading.textContent = name;

    const description = document.createElement("p");
    description.className = "gs-food-description";
    description.textContent = data?.description ||
      "This ingredient is listed for the dish. More information is not yet available.";

    copy.append(heading, description);
    selected.append(photo, copy);

    // Dietary information section.
    const divider = document.createElement("div");
    divider.className = "gs-food-divider";

    const title = document.createElement("h4");
    title.className = "gs-food-diet-title";
    title.textContent = "Plain ingredient properties";

    const badges = document.createElement("div");
    badges.className = "gs-food-badges";

    for (const tag of data?.tags || []) {
      const badge = document.createElement("span");
      badge.className = "gs-food-badge";

      const check = document.createElement("span");
      check.className = "gs-food-check";
      check.textContent = "✓";

      badge.append(
        check,
        document.createTextNode(tag)
      );

      badges.appendChild(badge);
    }

    const caution = document.createElement("p");
    caution.className = "gs-food-caution";

    caution.textContent = data
      ? "Applies to the plain ingredient, not necessarily its preparation. Confirm allergens with the restaurant."
      : "Dietary information has not been verified for this ingredient.";

    gsInfoCard.append(
      selected,
      divider,
      title,
      badges,
      caution
    );

    // Keep the GLB rotating and remove old labels.
    hideHotspot();
    gsSelectedLabel = null;
    gsWaitingForPosition = false;
    detailViewer.setAttribute("auto-rotate", "");
  }

  // Handle ingredient selection before the old
  // click handlers can display a 3D floating label.
  ingredientButtons.addEventListener(
    "click",
    event => {
      const button = event.target.closest(
        "button.ingredient-button"
      );

      if (
        !button ||
        !ingredientButtons.contains(button)
      ) return;

      event.preventDefault();
      event.stopImmediatePropagation();

      gsShowIngredientInformation(button);
    },
    true
  );

  // Update the information card when a different
  // meal loads and its ingredient buttons change.
  const gsIngredientObserver = new MutationObserver(
    () => {
      const buttons = ingredientButtons.querySelectorAll(
        "button.ingredient-button"
      );

      if (buttons.length) {
        gsShowIngredientInformation(buttons[0]);
      } else {
        gsInfoCard.textContent =
          "Ingredient details are not available for this meal yet.";
      }
    }
  );

  gsIngredientObserver.observe(
    ingredientButtons,
    { childList: true }
  );

  const gsInitialButton = ingredientButtons.querySelector(
    "button.ingredient-button"
  );

  if (gsInitialButton) {
    gsShowIngredientInformation(gsInitialButton);
  }

  // ==========================================
  // CUSTOM FOOD PROFILES FROM ONBOARDING
  // ==========================================

  const savedCustomProfiles =
    window.GrubOnboarding?.getProfiles() || [];

  
    savedCustomProfiles.forEach(profile => {
      const existingIndex = users.findIndex(
        user => user.id === profile.id
      );
  
      
if (existingIndex >= 0) {
  // Keep existing settings unless a saved edit overrides them.
  const current = users[existingIndex];

  users[existingIndex] = {
    ...current,
    ...profile,
    minMeals: current.minMeals,
    selected: current.selected
  };
}
 else {
        // Add genuinely new profiles.
        users.push(profile);
      }
    });
  // UPDATE JAMIE AND BRAD DEFAULT PROFILE PHOTOS
// Apply after saved profiles load so old photos don't override them.

users.forEach(user => {
  if (user.id === "demo-jamie") {
    user.image = "./jamie.JPG";
  }

  if (user.id === "demo-brad") {
    user.image = "./brad.jpg";
  }
});

  window.addEventListener("grub-profile-saved", event => {
    const newProfile = event.detail.profile;

    const existingIndex = users.findIndex(
      user => user.id === newProfile.id
    );

    if (existingIndex >= 0) {
      users[existingIndex] = newProfile;
    } else {
      users.push(newProfile);
    }

    state.activeUser = 0;
    renderUsers();
  });


  // Remove a profile for the current session.
  window.addEventListener("grub-profile-deleted", event => {
    const index = users.findIndex(
      user => user.id === event.detail.id
    );

    if (index === -1) return;

    users.splice(index, 1);
    state.activeUser = 0;
    renderUsers();
  });

  // ==========================================
  // END CUSTOM FOOD PROFILE INTEGRATION
  // ==========================================

  // Let the menu compatibility screen read the people
  // selected in Grub Scrub's Food Profiles screen.
  window.GrubScanProfiles = function () {
    return selectedUsers().map(user => ({
      id: user.id || user.name,
      name: user.name,
      filters: [...user.filters],
      restrictions: [...user.restrictions],
      requiresVerification: !!user.requiresVerification
    }));
  };

 
 
  // ==========================================
  // GRUB SCRUB COMPATIBILITY UPDATE
  // ==========================================

  // Calculate each selected person's compatibility
  // based on dietary restrictions and minimum meals.
  // The group score is the average of individual scores.

  groupCompatibility = function (restaurant) {
    const selected = selectedUsers();

    if (!selected.length) return 0;

    const total = selected.reduce((sum, user) => {
      const required = Math.max(
        1,
        Number(user.minMeals) || 1
      );

      const compatible = available(
        restaurant,
        user
      ).length;

      const individualPercentage = Math.min(
        100,
        (compatible / required) * 100
      );

      return sum + individualPercentage;
    }, 0);

    return Math.round(total / selected.length);
  };


  // ==========================================
  // RESTAURANT COMPATIBILITY RESULT
  // ==========================================

  renderResult = function () {
    const restaurant = restaurants[state.restaurant];

    const percentage = groupCompatibility(restaurant);
    const matched = groupMatch(restaurant);

    // Above 70% = positive compatibility.
    const positive = percentage > 70;

    resultTitle.textContent = `${percentage}% MATCH`;

    resultSubtitle.textContent = positive
    ? "Everyone has meal options here!"
    : "Not enough meals options for everyone";

    screens.result.classList.toggle(
      "no-match",
      !positive
    );

    resultCard.classList.toggle(
      "bad-match",
      !positive
    );

    resultCard.classList.toggle(
      "positive-compatibility",
      positive
    );

    resultIcon.className =
      "ph result-icon " +
      (positive ? "ph-check-circle" : "ph-x-circle");


    
    // Keep the match popup free of extra warning text.
    resultCard.querySelector(".gs-safety-note")?.remove();


    playSound(positive ? "bell" : "crunch");
  };


  // ==========================================
  // POSITIVE COMPATIBILITY STYLING
  // ==========================================

 
  // ==========================================
  // ORIGINAL FULL-SCREEN RESULT LAYOUT
  // Only change colors, never the card layout.
  // ==========================================

  const compatibilityStyle = document.createElement("style");

  compatibilityStyle.textContent = `

    /* Positive scores above 70%: green full screen */
    #screen-result:not(.no-match) {
      background: #d9f5e5 !important;
    }

    /* Preserve the original centered result layout */
    #screen-result .result-card {
      background: transparent !important;
      border: none !important;
      box-shadow: none !important;
      color: #281721 !important;
    }

    /* Keep the original text sizes and positioning */
    #screen-result .result-icon,
    #screen-result .result-title,
    #screen-result .result-subtitle {
      color: inherit !important;
    }

    /* Warning stays at the bottom, not inside a box */
    #screen-result .gs-safety-note {
      position: fixed;
      left: 20px;
      right: 20px;
      bottom: 32px;
      margin: 0 auto;
      padding: 0;
      max-width: 650px;
      font-size: 12px;
      font-weight: 400;
      line-height: 1.4;
      text-align: center;
      color: #281721;
      background: transparent;
      border: none;
    }

  `;

  document.head.appendChild(compatibilityStyle);



  // ==========================================
  // INITIALIZE EXISTING APPLICATION
  // ==========================================

  
  // ==========================================
  // BRONX RESTAURANT
  // VEGAN LATIN KITCHEN BEYOND
  // Real restaurant, simulated dietary classifications
  // ==========================================

  const bronxRestaurant = {
    name: "VEGAN Latin Kitchen Beyond",
    logo: RESTAURANT_LOGOS.veganLatinKitchen,
    demoFromSupabase: false,
    demoCompatibilityUnverified: true,

    meals: [
      {
        name: "Avocado Quinoa Platter",
        vegan: true,
        nutSafe: true,
        glutenFree: true,
        seafoodSafe: true,
        ingredients: [
          { name: "Quinoa" },
          { name: "Avocado" },
          { name: "Tomatoes" },
          { name: "Cucumbers" },
          { name: "Black beans" },
          { name: "Greens" }
        ]
      },
      {
        name: "Vegan Vegetables Tacos",
        vegan: true,
        nutSafe: true,
        glutenFree: true,
        seafoodSafe: true,
        ingredients: [
          { name: "Mixed vegetables" },
          { name: "Corn tortillas" },
          { name: "Pico de gallo" }
        ]
      },
      {
        name: "Vegetables Mofonguitos",
        vegan: true,
        nutSafe: true,
        glutenFree: true,
        seafoodSafe: true,
        ingredients: [
          { name: "Fried plantain cups" },
          { name: "Vegetables" },
          { name: "Additional ingredients unverified" }
        ]
      },
      {
        name: "Tofu Vegetables Stir Fry",
        vegan: true,
        nutSafe: true,
        glutenFree: true,
        seafoodSafe: true,
        ingredients: [
          { name: "Tofu" },
          { name: "Vegetables" },
          { name: "Sauce ingredients unverified" }
        ]
      },
      {
        name: "Vegan Chicken Quinoa Platter",
        vegan: true,
        nutSafe: true,
        glutenFree: true,
        seafoodSafe: true,
        ingredients: [
          { name: "Quinoa" },
          { name: "Black beans" },
          { name: "Tomatoes" },
          { name: "Vegan chicken" },
          { name: "Greens" },
          { name: "Vegan chicken ingredients unverified" }
        ]
      }
    ]
  };

  // The true values above are prototype assumptions.
  // Nut-free, gluten-free, and seafood-allergy safety
  // have NOT been established for these real dishes.

  function addBronxRestaurant() {
    const exists = restaurants.some(
      restaurant => restaurant.name === bronxRestaurant.name
    );

    if (exists) return;

    

bronxRestaurant.meals.forEach(meal => {
  meal.model =
    NEW_MEAL_MODELS["VEGAN Latin Kitchen Beyond"]?.[meal.name] || null;
});


restaurants.push(bronxRestaurant);

    // Coordinates for 2618 Jerome Avenue, Bronx.
    analyzerRestaurantLocations.push({
      lat: 40.86688,
      lon: -73.897815
    });

    if (state.screen === "analyzer") {
      renderAnalyzerRecommendations();
    }

    if (state.screen === "recall") {
      renderRecallList();
    }
  }

  // ==========================================
  // MENU SCANNER IMPROVEMENTS
  // OCR, PHOTO FLAGS, LIVE MENU MATCHING
  // ==========================================

  const gsMenuAudit = {
    text: "",
    warnings: [],
    analysis: null
  };

  const gsRules = [
    {
      profile: "Jamie",
      pattern: /\b(beef|pork|chicken|bacon|ham|milk|butter|cheese|egg|eggs|honey|gelatin|shrimp|salmon|fish|steak|cream|yogurt|mayonnaise|mayo|dairy)\b/i
    },
    {
      profile: "Gus",
      pattern: /\b(peanuts?|walnuts?|almonds?|cashews?|pistachios?|pecans?|hazelnuts?|sesame|nut butter)\b/i
    },
    {
      profile: "Brad",
      pattern: /\b(wheat|barley|rye|semolina|couscous|bulgur|flour|bread|pasta|noodles|breadcrumbs|shrimp|prawns?|crab|lobster|oysters?|mussels?|clams?|salmon|tuna|anchov(?:y|ies)|fish)\b/i
    }
  ];

  // Calculate a potential match from the actual OCR text.

  // ==========================================
  // MENU-BASED COMPATIBILITY CALCULATION
  // Works with priced and unpriced menus.
  // ==========================================

  function gsAnalyzeRecognizedMenu(text) {
    const profiles = selectedUsers();

    const lines = String(text || "")
      .split(/\r?\n/)
      .map(line => line.replace(/\s+/g, " ").trim())
      .filter(Boolean);

    const emptyResult = {
      percentage: null,
      count: 0,
      flagged: 0,
      items: [],
      note: "Not enough identifiable dishes to estimate a menu match."
    };

    if (!profiles.length || !lines.length) {
      return emptyResult;
    }

    const ignoredHeadings = [
      /^(chef'?s? selection|our menu|main courses?|starters?|appetizers?|desserts?|drinks?|beverages?|sides?|specials?|entrees?|entrées?|lunch|dinner|breakfast|brunch)$/i,
      /^(please inform|all prices|taxes|gratuity|allergies|dietary restrictions)/i
    ];

    function cleanTitle(line) {
      return line
        .replace(/\s*(?:\$|USD)\s*\d+(?:\.\d{2})?\s*$/i, "")
        .replace(/\s+\d{1,3}\.\d{2}\s*$/, "")
        .replace(/[•·\s]+$/, "")
        .trim();
    }

    function isTitle(line) {
      const title = cleanTitle(line);

      if (title.length < 5 || title.length > 85) return false;
      if (!/[a-zA-ZÀ-ÿ]/.test(title)) return false;
      if (ignoredHeadings.some(rule => rule.test(title))) {
        return false;
      }

      // Explicit price at the end of a dish name.
      const priced =
        /(?:\$|USD)\s*\d+(?:\.\d{2})?\s*$/i.test(line) ||
        /\s+\d{1,3}\.\d{2}\s*$/.test(line);

      if (priced) return true;

      // Recognize uppercase dish headings even without prices.
      const letters = title.match(/[a-zA-ZÀ-ÿ]/g) || [];
      const uppercase = letters.filter(
        character =>
          character === character.toUpperCase() &&
          character !== character.toLowerCase()
      );

      const uppercaseRatio = letters.length
        ? uppercase.length / letters.length
        : 0;

      const words = title.split(/\s+/);

      return (
        uppercaseRatio >= 0.75 &&
        words.length <= 10 &&
        letters.length >= 7 &&
        !/[.!?]$/.test(title)
      );
    }

    // Group dish headings with the descriptions below them.
    const dishes = [];
    let current = null;

    for (const line of lines) {
      if (isTitle(line)) {
        if (current) dishes.push(current);

        current = {
          name: cleanTitle(line),
          description: []
        };
      } else if (current) {
        // Skip footer notes and section headings.
        if (
          ignoredHeadings.some(rule => rule.test(line)) ||
          /^please\b/i.test(line)
        ) {
          continue;
        }

        current.description.push(line);
      }
    }

    if (current) dishes.push(current);

    // Remove duplicate headings from repeated OCR readings.
    const uniqueDishes = [];
    const seen = new Set();

    for (const dish of dishes) {
      const key = dish.name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]/g, "");

      if (!key || seen.has(key)) continue;

      seen.add(key);
      uniqueDishes.push(dish);
    }

    // Specific visible ingredients that may conflict with profiles.
    const rules = {
      Jamie: /\b(beef|pork|chicken|bacon|ham|milk|butter|cheese|egg|eggs|honey|gelatin|shrimp|prawns?|salmon|fish|steak|cream|yogurt|dairy|burrata|parmesan|pecorino|scallops?|mozzarella|ricotta|anchov(?:y|ies))\b/i,

      Gus: /\b(peanuts?|walnuts?|almonds?|cashews?|pistachios?|pecans?|hazelnuts?|pine nuts?|pesto)\b/i,

      Brad: /\b(wheat|barley|rye|semolina|couscous|bulgur|flour|bread|pasta|noodles|breadcrumbs|tagliatelle|spaghetti|linguine|fettuccine|shrimp|prawns?|crab|lobster|oysters?|mussels?|clams?|scallops?|salmon|tuna|anchov(?:y|ies)|fish)\b/i
    };

    const analyzed = uniqueDishes.map(dish => {
      const combined = [
        dish.name,
        ...dish.description
      ].join(" ");

      // Don't flag explicitly vegan substitutes as animal meat.
      const normalized = combined
        .replace(/\bvegan chicken\b/gi, "plant protein")
        .replace(/\bvegan cheese\b/gi, "plant cheese substitute")
        .replace(/\bplant.based milk\b/gi, "plant beverage")
        .replace(/\bcoconut milk\b/gi, "coconut beverage")
        .replace(/\bvegan mayo\b/gi, "plant dressing");

      const conflicts = profiles
        .filter(profile => {
          const pattern = rules[profile.name];

          return pattern
            ? pattern.test(normalized)
            : false;
        })
        .map(profile => profile.name);

      return {
        name: dish.name,
        description: dish.description.join(" "),
        conflicts,
        potentialMatch: conflicts.length === 0
      };
    });

    // Do not invent a percentage from insufficient OCR.
    if (analyzed.length < 2) {
      return {
        ...emptyResult,
        count: analyzed.length,
        items: analyzed
      };
    }

    const unflagged = analyzed.filter(
      dish => dish.potentialMatch
    ).length;

    const flagged = analyzed.length - unflagged;

    const percentage = Math.round(
      100 * unflagged / analyzed.length
    );

    return {
      percentage,
      count: analyzed.length,
      flagged,
      items: analyzed,
      note:
        `${unflagged} of ${analyzed.length} detected dishes ` +
        `have no recognized conflicts for the selected profiles. ` +
        `${flagged} have potential conflicts. ` +
        "This is an OCR screening estimate, not verified " +
        "ingredient or allergy safety. Confirm with the restaurant."
    };
  }


  // Update the scanned-menu percentage.
  function gsShowMenuScore(analysis) {
    if (!analysis || analysis.percentage === null) {
      menuResultsMatchLabel.textContent =
        "MENU MATCH UNAVAILABLE";

      menuResultsProgressFill.style.width = "0%";

      menuResultsProgress.setAttribute(
        "aria-valuetext",
        "Insufficient menu information"
      );

      menuResultsProgress.removeAttribute("aria-valuenow");
    } else {
      menuResultsMatchLabel.textContent =
        `${analysis.percentage}% POTENTIAL MATCH`;

      menuResultsProgressFill.style.width =
        `${analysis.percentage}%`;

      menuResultsProgress.setAttribute(
        "aria-valuenow",
        String(analysis.percentage)
      );

      menuResultsProgress.setAttribute(
        "aria-valuetext",
        analysis.note
      );
    }

    menuFlagsMessage.hidden = false;
    menuFlagsMessage.textContent =
      analysis?.note || "Menu not analyzed";
  }

  // ==========================================
  // RED FLAGS WITH PROFILE PHOTOS
  // ==========================================

  
  // ==========================================
  // INDIVIDUAL NON-OVERLAPPING AR FLAGS
  // ==========================================

  renderMenuARFlags = function (data, imageWidth, imageHeight) {
    clearMenuARFlags();

    const bounds = getMenuVideoBounds(imageWidth, imageHeight);
    const selected = selectedUsers();
    const words = getOCRWords(data);
    const warnings = [];
    const placed = [];

    const padding = 5;
    const gap = 7;
    const maxFlags = 16;

    // Convert OCR word positions to screen coordinates.
    const textBoxes = words
      .filter(word => word?.bbox && word?.text)
      .map(word => ({
        left: bounds.left + word.bbox.x0 * bounds.scale,
        right: bounds.left + word.bbox.x1 * bounds.scale,
        top: bounds.top + word.bbox.y0 * bounds.scale,
        bottom: bounds.top + word.bbox.y1 * bounds.scale
      }));

    function intersects(a, b, spacing = 0) {
      return !(
        a.right + spacing <= b.left ||
        a.left >= b.right + spacing ||
        a.bottom + spacing <= b.top ||
        a.top >= b.bottom + spacing
      );
    }

    function isFree(x, y, width, height) {
      const box = {
        left: x,
        top: y,
        right: x + width,
        bottom: y + height
      };

      // Keep every badge inside the camera view.
      if (
        box.left < padding ||
        box.top < padding ||
        box.right > bounds.width - padding ||
        box.bottom > bounds.height - padding
      ) {
        return false;
      }

      // Never overlap an existing badge.
      if (placed.some(other => intersects(box, other, gap))) {
        return false;
      }

      // Avoid covering recognized menu text.
      if (textBoxes.some(text => intersects(box, text, 3))) {
        return false;
      }

      return true;
    }

    // Find the nearest empty spot around an ingredient.
    function findPosition(anchor, width, height) {
      const preferredY = anchor.y - height / 2;

      const xCandidates = [
        anchor.right + 12,
        anchor.left - width - 12,
        bounds.width - width - 10,
        10
      ];

      // Try the same line first, then nearby rows.
      const offsets = [0];

      for (let step = 1; step <= 12; step++) {
        offsets.push(step * 12, -step * 12);
      }

      for (const offset of offsets) {
        const y = preferredY + offset;

        for (const x of xCandidates) {
          if (isFree(x, y, width, height)) {
            return { x, y };
          }
        }
      }

      // Search unused space across the camera view.
      for (
        let y = padding;
        y <= bounds.height - height - padding;
        y += 10
      ) {
        for (
          let x = bounds.width - width - padding;
          x >= padding;
          x -= 10
        ) {
          if (isFree(x, y, width, height)) {
            return { x, y };
          }
        }
      }

      // Never place a badge over text or another badge.
      return null;
    }

    const candidates = [];

    // Create a separate warning for each affected profile.
    for (const word of words) {
      if (!word?.bbox || !word?.text) continue;
      if (Number(word.confidence ?? 0) < 40) continue;

      const normalized = word.text
        .toLowerCase()
        .replace(/[^a-z]/g, "");

      if (!normalized) continue;

      const affected = selected.filter(profile =>
        gsRules.some(rule =>
          rule.profile === profile.name &&
          rule.pattern.test(normalized)
        )
      );

      if (!affected.length) continue;

      const anchor = {
        left: bounds.left + word.bbox.x0 * bounds.scale,
        right: bounds.left + word.bbox.x1 * bounds.scale,
        y:
          bounds.top +
          ((word.bbox.y0 + word.bbox.y1) / 2) *
          bounds.scale
      };

      for (const profile of affected) {
        candidates.push({
          word: normalized,
          profile,
          anchor
        });
      }
    }

    // Process top to bottom for predictable placement.
    candidates.sort((a, b) => a.anchor.y - b.anchor.y);

    for (const item of candidates) {
      if (placed.length >= maxFlags) break;

      const badge = document.createElement("div");
      badge.className = "menu-ar-warning";

      badge.style.cssText = `
        position: absolute;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        padding: 4px 6px;
        background: rgba(20,20,20,0.9);
        border-radius: 20px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        z-index: 30;
        white-space: nowrap;
        visibility: hidden;
        box-sizing: border-box;
      `;

      // Red flag icon.
      const flag = document.createElement("span");
      flag.setAttribute("aria-hidden", "true");

      flag.style.cssText = `
        position: relative;
        display: inline-block;
        width: 22px;
        height: 26px;
        flex-shrink: 0;
      `;

      flag.innerHTML = `
        <span style="
          position:absolute;
          left:3px;
          top:2px;
          width:2px;
          height:22px;
          background:white;
          border-radius:2px;
        "></span>
        <span style="
          position:absolute;
          left:5px;
          top:3px;
          width:16px;
          height:14px;
          background:#f2273f;
          clip-path:polygon(
            0 0,
            100% 0,
            75% 50%,
            100% 100%,
            0 100%
          );
        "></span>
      `;

      // Profile photo.
      
const photo = document.createElement("img");

photo.crossOrigin = "anonymous";
photo.src = item.profile.image;
photo.alt = "";


      photo.style.cssText = `
        width: 27px;
        height: 27px;
        border-radius: 50%;
        object-fit: cover;
        border: 2px solid white;
        box-sizing: border-box;
        flex-shrink: 0;
      `;

      badge.append(flag, photo);

      // Accessibility label, without visible text.
      badge.setAttribute("role", "img");

      badge.setAttribute(
        "aria-label",
        `Possible dietary conflict for ${item.profile.name}: ${item.word}`
      );

      menuARFlagLayer.appendChild(badge);

      const width = badge.offsetWidth || 67;
      const height = badge.offsetHeight || 35;

      const position = findPosition(
        item.anchor,
        width,
        height
      );

      if (!position) {
        // No space available: don't cover the menu.
        badge.remove();
        continue;
      }

      badge.style.left = `${position.x}px`;
      badge.style.top = `${position.y}px`;
      badge.style.visibility = "visible";

      placed.push({
        left: position.x,
        top: position.y,
        right: position.x + width,
        bottom: position.y + height
      });

      warnings.push({
        word: item.word,
        profiles: [item.profile.name]
      });
    }

    lastDetectedMenuWarnings = warnings;
    gsMenuAudit.warnings = warnings;

    return placed.length;
  };

  // ==========================================
  // MULTI-COLOR MENU OCR
  // ==========================================

  startLiveMenuOCR = async function () {
    const generation = ++menuOCRGeneration;

    const active = () =>
      generation === menuOCRGeneration &&
      state.screen === "menuScanner" &&
      !!menuCameraStream;

    let worker;

    try {
      worker = await getMenuOCRWorker();
    } catch (error) {
      console.warn("Menu OCR:", error);

      if (active()) {
        menuCameraStatus.textContent =
          "Text recognition unavailable";
      }
      return;
    }

    if (!active()) return;

    const canvas = document.createElement("canvas");

    const ctx = canvas.getContext("2d", {
      willReadFrequently: true
    });

    if (!ctx) return;

    const score = result => {
      const words = getOCRWords(result.data).filter(w =>
        Number(w.confidence ?? 0) >= 35 &&
        /[a-z]{2}/i.test(w.text || "")
      );

      const avg = words.length
        ? words.reduce(
            (n, w) => n + Number(w.confidence),
            0
          ) / words.length
        : 0;

      return words.length * 4 + avg;
    };

    let pass = 0;

    while (active()) {
      try {
        const video = menuCameraVideo;

        if (video.videoWidth && video.videoHeight) {
          const scale = Math.min(
            2,
            1800 / video.videoWidth
          );

          canvas.width = Math.round(
            video.videoWidth * scale
          );

          canvas.height = Math.round(
            video.videoHeight * scale
          );

          ctx.drawImage(
            video,
            0,
            0,
            canvas.width,
            canvas.height
          );

          const original = ctx.getImageData(
            0,
            0,
            canvas.width,
            canvas.height
          );

          const run = async mode => {
            const pixels = new Uint8ClampedArray(
              original.data
            );

            for (
              let i = 0;
              i < pixels.length;
              i += 4
            ) {
              const r = pixels[i];
              const g = pixels[i + 1];
              const b = pixels[i + 2];

              const light = Math.max(r, g, b);
              const dark = Math.min(r, g, b);

              let v = mode === 1
                ? light
                : mode === 2
                ? dark
                : 0.299 * r +
                  0.587 * g +
                  0.114 * b;

              if (mode === 3) {
                v = 255 - v;
              }

              v = Math.max(
                0,
                Math.min(
                  255,
                  (v - 128) * 1.22 + 128
                )
              );

              pixels[i] = v;
              pixels[i + 1] = v;
              pixels[i + 2] = v;
            }

            ctx.putImageData(
              new ImageData(
                pixels,
                canvas.width,
                canvas.height
              ),
              0,
              0
            );

            return worker.recognize(
              canvas,
              {},
              { text: true, blocks: true }
            );
          };

          menuCameraStatus.textContent =
            "Reading menu...";

          const primary = await run(pass % 4);

          if (!active()) return;

          let best = primary;

          if (score(primary) < 90) {
            const alternate = await run(
              (pass + 2) % 4
            );

            if (!active()) return;

            if (
              score(alternate) > score(best)
            ) {
              best = alternate;
            }
          }

          const found = getOCRWords(
            best.data
          ).filter(w =>
            Number(w.confidence ?? 0) >= 35
          );

          if (found.length >= 3) {
            gsMenuAudit.text = String(
              best.data.text || ""
            ).trim();

            lastRecognizedMenuText =
              gsMenuAudit.text;

            gsMenuAudit.analysis =
              gsAnalyzeRecognizedMenu(
                gsMenuAudit.text
              );

            document.dispatchEvent(
              new CustomEvent(
                "grub-live-menu-text",
                {
                  detail: {
                    text: gsMenuAudit.text
                  }
                }
              )
            );

            renderMenuARFlags(
              best.data,
              canvas.width,
              canvas.height
            );

            menuCameraStatus.textContent =
  `Detected ${gsMenuAudit.analysis.count} menu dishes. ` +
  (gsMenuAudit.analysis.percentage === null
    ? "Match unavailable."
    : `${gsMenuAudit.analysis.percentage}% with no detected conflicts.`);
          } else {
            clearMenuARFlags();

            menuCameraStatus.textContent =
              "Move closer and hold the menu steady";
          }

          pass++;
        }
      } catch (error) {
        console.warn(
          "Menu OCR frame:",
          error
        );

        if (active()) {
          menuCameraStatus.textContent =
            "Try another angle or brighter lighting";
        }
      }

      if (active()) {
        await new Promise(resolve =>
          setTimeout(resolve, 1200)
        );
      }
    }
  };

  // ==========================================
  // SAVE SCANNED MENU ANALYSIS
  // ==========================================

  const gsOriginalSaveMenu =
    saveCapturedMenu;

  saveCapturedMenu = function () {
    lastRecognizedMenuText =
      gsMenuAudit.text ||
      lastRecognizedMenuText;

    lastDetectedMenuWarnings =
      gsMenuAudit.warnings;

    const saved = gsOriginalSaveMenu();

    if (saved) {
      try {
        const items = getSavedMenuScans();

        if (items.length) {
          items[0].menuAnalysis =
            gsMenuAudit.analysis ||
            gsAnalyzeRecognizedMenu(
              gsMenuAudit.text
            );

          items[0].potentialWarnings =
            gsMenuAudit.warnings;

          items[0].recognizedText =
            gsMenuAudit.text;

          localStorage.setItem(
            MENU_SCAN_STORAGE_KEY,
            JSON.stringify(items)
          );

          renderRecallList();
        }
      } catch (error) {
        console.warn(
          "Menu analysis save:",
          error
        );
      }
    }

    return saved;
  };

  const gsOriginalOpenResults =
    openMenuResults;

  openMenuResults = function (
    photo,
    fromRecall = false
  ) {
    gsOriginalOpenResults(
      photo,
      fromRecall
    );

    const item = getSavedMenuScans().find(
      entry => entry.photo === photo
    );

    gsShowMenuScore(
      item?.menuAnalysis ||
      gsAnalyzeRecognizedMenu(
        item?.recognizedText || ""
      )
    );
  };

  const gsOriginalRecall =
    renderRecallList;

  renderRecallList = function () {
    gsOriginalRecall();

    const items = getSavedMenuScans();

    const cards = [
      ...recallList.querySelectorAll(
        ".menu-photo-recall"
      )
    ];

    cards.forEach((card, index) => {
      const analysis =
        items[index]?.menuAnalysis;

      const score = card.querySelector(
        ".recall-score"
      );

      if (score && analysis) {
        score.textContent =
          analysis.percentage === null
            ? "Match unavailable"
            : `${analysis.percentage}% potential match`;
      }
    });
  };

  // Reset menu findings before a new scan.
  const gsOriginalStartMenuCamera =
    startMenuCamera;

  startMenuCamera = async function () {
    gsMenuAudit.text = "";
    gsMenuAudit.warnings = [];
    gsMenuAudit.analysis = null;

    return gsOriginalStartMenuCamera();
  };


  // ==========================================
  // UNIFIED MENU COMPATIBILITY + GROUPED FLAGS
  // ==========================================

  const gsScreeningPatterns = {
    vegan: /\b(beef|pork|chicken|bacon|ham|milk|butter|cheese|eggs?|honey|gelatin|shrimp|salmon|fish|steak|cream|yogurt|dairy|burrata|parmesan|pecorino|scallops?|mozzarella|ricotta|anchov(?:y|ies))\b/i,

    nutSafe: /\b(peanuts?|walnuts?|almonds?|cashews?|pistachios?|pecans?|hazelnuts?|pine\s+nuts?|macadamia|brazil\s+nuts?)\b/i,

    glutenFree: /\b(wheat|barley|rye|semolina|couscous|bulgur|flour|bread|pasta|noodles|breadcrumbs|tagliatelle|spaghetti|linguine|fettuccine)\b/i,

    seafoodSafe: /\b(shrimp|prawns?|crab|lobster|oysters?|mussels?|clams?|scallops?|salmon|tuna|anchov(?:y|ies)|fish)\b/i
  };

  // Analyze complete dishes, including their descriptions.
  gsAnalyzeRecognizedMenu = function (text) {
    const profiles = selectedUsers().filter(person =>
      !window.GrubLiveScan ||
      window.GrubLiveScan.includesUser(person.name)
    );

    const lines = String(text || "")
      .split(/\r?\n/)
      .map(s => s.replace(/\s+/g, " ").trim())
      .filter(Boolean);

    const dishes = [];

    const heading =
      /^(chef'?s? selection|our menu|menu|maison sauce|mains?|entrees?|entrées?|starters?|appetizers?|desserts?|sides?|drinks?|beverages?|specials?|please inform|allergies|dietary restrictions|all prices|taxes|gratuity)$/i;

    const clean = s =>
      s.replace(
        /\s*(?:\$\s*\d+(?:\.\d{2})?|\d+\.\d{2})\s*$/,
        ""
      ).trim();

    const isTitle = s => {
      const t = clean(s);

      if (
        t.length < 5 ||
        t.length > 90 ||
        heading.test(t) ||
        /^please\b/i.test(t)
      ) {
        return false;
      }

      const letters = t.match(/[a-zA-ZÀ-ÿ]/g) || [];
      if (letters.length < 6) return false;

      const upper =
        letters.filter(c => c === c.toUpperCase()).length /
        letters.length;

      const priced =
        /(?:\$\s*\d+(?:\.\d{2})?|\d+\.\d{2})\s*$/.test(s);

      return priced || (
        upper > 0.78 &&
        t.split(/\s+/).length <= 10
      );
    };

    // Group descriptions beneath their dish titles.
    for (const line of lines) {
      if (isTitle(line)) {
        dishes.push({
          name: clean(line),
          description: []
        });
      } else if (
        dishes.length &&
        !heading.test(line) &&
        !/^please\b/i.test(line)
      ) {
        dishes[dishes.length - 1].description.push(line);
      }
    }

    // Eliminate duplicate recognized dishes.
    const unique = [
      ...new Map(
        dishes.map(d => [d.name.toLowerCase(), d])
      ).values()
    ];

    // Unknown profile restrictions cannot be verified.
    const unsupported = profiles.some(p =>
      p.requiresVerification ||
      !p.filters?.length ||
      p.filters.some(f => !gsScreeningPatterns[f])
    );

    const items = unique.map(d => {
      const phrase = (
        d.name + " " + d.description.join(" ")
      )
        .replace(
          /\bvegan\s+(chicken|cheese|beef|fish)\b/gi,
          "plant substitute"
        )
        .replace(
          /\bcoconut milk\b/gi,
          "coconut beverage"
        )
        .replace(
          /\bplant.based milk\b/gi,
          "plant beverage"
        );

      const profilesAffected = profiles.filter(p =>
        p.filters.some(f =>
          gsScreeningPatterns[f]?.test(phrase)
        )
      );

      return {
        name: d.name,
        description: d.description.join(" "),
        conflicts: profilesAffected.map(p => p.name),
        potentialMatch: profilesAffected.length === 0
      };
    });

    const eligible =
      items.length >= 2 &&
      profiles.length > 0 &&
      !unsupported;

    const unflagged = items.filter(
      item => item.potentialMatch
    ).length;

    return {
      percentage: eligible
        ? Math.round(100 * unflagged / items.length)
        : null,

      count: items.length,
      flagged: items.length - unflagged,
      items,

      note: eligible
        ? `${unflagged} of ${items.length} recognized dishes ` +
          "have no detected conflicts. This does not verify " +
          "ingredient safety or cross-contact."
        : "Not enough identifiable dishes or unsupported " +
          "profile restrictions. Match unavailable."
    };
  };

  // ==========================================
  // SAME ANALYSIS DRIVES SCORE AND AR FLAGS
  // ==========================================

  renderMenuARFlags = function (
    data,
    imageWidth,
    imageHeight
  ) {
    clearMenuARFlags();

    const analysis = gsAnalyzeRecognizedMenu(
      data?.text || ""
    );

    gsMenuAudit.analysis = analysis;
    gsMenuAudit.text = String(data?.text || "");
    lastRecognizedMenuText = gsMenuAudit.text;

    // Update the existing results percentage.
    gsShowMenuScore(analysis);

    // Update the live compatibility display.
    const label = analysis.percentage === null
      ? "Match unavailable"
      : `${analysis.percentage}% POTENTIAL MATCH · ${analysis.count} dishes`;

    const scanner = screens.menuScanner;

    const leaves = scanner
      ? [...scanner.querySelectorAll("*")].filter(el =>
          el.children.length === 0 &&
          /^(not enough menu data|\d+%\s*(?:potential\s*)?match|match unavailable)$/i.test(
            el.textContent.trim()
          )
        )
      : [];

    if (leaves.length) {
      
      leaves[0].textContent = label;

      const percent = analysis.percentage;

      const matchColor =
        percent > 70 ? "#d9f5e5" : "#f2273f";

      const bar = leaves[0].parentElement || leaves[0];

      bar.style.background = percent === null
        ? "#808080"
        : `linear-gradient(to right,
            ${matchColor} 0%,
            ${matchColor} ${percent}%,
            #808080 ${percent}%,
            #808080 100%)`;

      bar.style.borderRadius = "30px";
      bar.style.color = percent > 70 ? "#111" : "#fff";

    } else if (scanner) {
      let indicator = scanner.querySelector(
        "#gs-camera-match-score"
      );

      if (!indicator) {
        indicator = document.createElement("div");
        indicator.id = "gs-camera-match-score";

        indicator.style.cssText = `
          padding: 10px 16px;
          margin: 8px;
          border-radius: 12px;
          background: #777;
          color: white;
          font-weight: 700;
          text-align: center;
        `;

        const camera = scanner.querySelector(
          ".menu-camera-container"
        );

        if (camera) camera.before(indicator);
        else scanner.prepend(indicator);
      }

      indicator.textContent = label;
    }

    // ==========================================
    // NON-OVERLAPPING BADGE PLACEMENT
    // ==========================================

    const bounds = getMenuVideoBounds(
      imageWidth,
      imageHeight
    );

    const words = getOCRWords(data).filter(
      w => w?.bbox && w?.text
    );

    const boxes = words.map(w => ({
      l: bounds.left + w.bbox.x0 * bounds.scale,
      r: bounds.left + w.bbox.x1 * bounds.scale,
      t: bounds.top + w.bbox.y0 * bounds.scale,
      b: bounds.top + w.bbox.y1 * bounds.scale
    }));

    const occupied = [];
    const warnings = [];

    const overlaps = (a, b, gap = 0) =>
      a.l < b.r + gap &&
      a.r + gap > b.l &&
      a.t < b.b + gap &&
      a.b + gap > b.t;

    const free = (x, y, w, h) => {
      const b = {
        l: x,
        r: x + w,
        t: y,
        b: y + h
      };

      return (
        x >= 4 &&
        y >= 4 &&
        b.r <= bounds.width - 4 &&
        b.b <= bounds.height - 4 &&
        !occupied.some(o => overlaps(b, o, 7)) &&
        !boxes.some(o => overlaps(b, o, 3))
      );
    };

    // One badge per dish, with every affected profile.
    for (const dish of analysis.items) {
      if (
        !dish.conflicts.length ||
        warnings.length >= 10
      ) {
        continue;
      }

      const profiles = selectedUsers().filter(p =>
        dish.conflicts.includes(p.name) &&
        (
          !window.GrubLiveScan ||
          window.GrubLiveScan.includesUser(p.name)
        )
      );

      if (!profiles.length) continue;

      // Find the dish title in the live OCR positions.
      const titleWords = dish.name
        .toLowerCase()
        .match(/[a-zà-ÿ]{4,}/g) || [];

      const anchor = words.find(w =>
        titleWords.includes(
          w.text
            .toLowerCase()
            .replace(/[^a-zà-ÿ]/g, "")
        )
      );

      if (!anchor) continue;

      const badge = document.createElement("div");
      badge.className = "menu-ar-warning";

      badge.style.cssText = `
        position: absolute;
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 4px 6px;
        border-radius: 22px;
        background: rgba(15,15,15,.9);
        white-space: nowrap;
        visibility: hidden;
        z-index: 30;
        box-sizing: border-box;
      `;

      // Single red flag.
      const flag = document.createElement("span");
      flag.setAttribute("aria-hidden", "true");

      flag.style.cssText = `
        display: inline-block;
        width: 21px;
        height: 26px;
        position: relative;
        flex-shrink: 0;
      `;

      flag.innerHTML = `
        <span style="
          position:absolute;
          left:3px;
          top:2px;
          width:2px;
          height:22px;
          background:white;
        "></span>
        <span style="
          position:absolute;
          left:5px;
          top:3px;
          width:16px;
          height:14px;
          background:#f2273f;
          clip-path:polygon(
            0 0,100% 0,75% 50%,100% 100%,0 100%
          );
        "></span>
      `;

      badge.append(flag);

      // Add all affected profile photos beside the flag.
      for (const profile of profiles) {
        
const img = document.createElement("img");

img.crossOrigin = "anonymous";
img.src = profile.image;
img.alt = "";


        img.style.cssText = `
          width: 27px;
          height: 27px;
          object-fit: cover;
          border: 2px solid white;
          border-radius: 50%;
          box-sizing: border-box;
        `;

        badge.append(img);
      }

      badge.setAttribute("role", "img");

      badge.setAttribute(
        "aria-label",
        `Possible conflict: ${dish.name} for ${dish.conflicts.join(", ")}`
      );

      menuARFlagLayer.append(badge);

      const width =
        badge.offsetWidth || 60 + profiles.length * 32;

      const height = badge.offsetHeight || 35;

      const ax =
        bounds.left + anchor.bbox.x1 * bounds.scale;

      const ay =
        bounds.top +
        (anchor.bbox.y0 + anchor.bbox.y1) /
          2 * bounds.scale;

      let position = null;

      // Search nearby available spaces without covering text.
      for (
        let step = 0;
        step <= 18 && !position;
        step++
      ) {
        for (
          const dy of step
            ? [step * 13, -step * 13]
            : [0]
        ) {
          const y = ay - height / 2 + dy;

          for (
            const x of [
              ax + 10,
              bounds.width - width - 8,
              8
            ]
          ) {
            if (free(x, y, width, height)) {
              position = { x, y };
              break;
            }
          }

          if (position) break;
        }
      }

      if (!position) {
        badge.remove();
        continue;
      }

      badge.style.left = position.x + "px";
      badge.style.top = position.y + "px";
      badge.style.visibility = "visible";

      occupied.push({
        l: position.x,
        r: position.x + width,
        t: position.y,
        b: position.y + height
      });

      warnings.push({
        word: dish.name,
        profiles: dish.conflicts
      });
    }

    lastDetectedMenuWarnings = warnings;
    gsMenuAudit.warnings = warnings;

    return warnings.length;
  };


  // ==========================================
  // FIX MENU SAVE -> RECALL COMPATIBILITY
  // ==========================================

  let gsBestMenuScan = null;

  document.addEventListener(
    "grub-live-profile-filter-change",
    () => {
      if (state.screen !== "menuScanner") return;

      clearMenuARFlags();

      gsBestMenuScan = null;

      const analysis = gsAnalyzeRecognizedMenu(
        gsMenuAudit.text || ""
      );

      gsMenuAudit.analysis = analysis;
      gsMenuAudit.warnings = [];
      lastDetectedMenuWarnings = [];

      gsShowMenuScore(analysis);
    }
  );

  // Keep the most complete valid scan while the camera runs.
  const gsPreviousFlagRenderer = renderMenuARFlags;

  renderMenuARFlags = function (...args) {
    const result = gsPreviousFlagRenderer(...args);
    const analysis = gsMenuAudit.analysis;

    if (
      analysis &&
      Number.isFinite(analysis.percentage) &&
      analysis.count >= 2
    ) {
      if (
        !gsBestMenuScan ||
        analysis.count >= gsBestMenuScan.analysis.count
      ) {
        gsBestMenuScan = {
          analysis: JSON.parse(JSON.stringify(analysis)),
          text: gsMenuAudit.text,
          warnings: JSON.parse(
            JSON.stringify(gsMenuAudit.warnings || [])
          )
        };
      }
    }

    return result;
  };

  // Start a new scan with no previous menu data.
  const gsPreviousCameraStart = startMenuCamera;

  startMenuCamera = function (...args) {
    gsBestMenuScan = null;
    return gsPreviousCameraStart(...args);
  };

  // Preserve the recognized percentage when saving.
  const gsPreviousMenuSave = saveCapturedMenu;

  saveCapturedMenu = function (...args) {
    if (gsBestMenuScan) {
      gsMenuAudit.analysis = gsBestMenuScan.analysis;
      gsMenuAudit.text = gsBestMenuScan.text;
      gsMenuAudit.warnings = gsBestMenuScan.warnings;

      lastRecognizedMenuText = gsBestMenuScan.text;
      lastDetectedMenuWarnings =
        gsBestMenuScan.warnings;
    }

    const saved = gsPreviousMenuSave(...args);

    if (saved) {
      try {
        const scans = getSavedMenuScans();

        if (scans.length) {
          const analysis =
            gsBestMenuScan?.analysis ||
            gsMenuAudit.analysis ||
            gsAnalyzeRecognizedMenu(
              scans[0].recognizedText || ""
            );

          scans[0].menuAnalysis = analysis;
          scans[0].recognizedText =
            gsBestMenuScan?.text ||
            scans[0].recognizedText ||
            "";

          scans[0].potentialWarnings =
            gsBestMenuScan?.warnings ||
            scans[0].potentialWarnings ||
            [];

          localStorage.setItem(
            MENU_SCAN_STORAGE_KEY,
            JSON.stringify(scans)
          );
        }

        renderRecallList();
      } catch (error) {
        console.warn(
          "Could not preserve scanned menu score:",
          error
        );
      }
    }

    return saved;
  };

  // Display the saved score on each Recall card.
  const gsPreviousRecallRender = renderRecallList;

  renderRecallList = function (...args) {
    const result = gsPreviousRecallRender(...args);

    const scans = getSavedMenuScans();

    const cards = recallList.querySelectorAll(
      ".menu-photo-recall"
    );

    cards.forEach((card, index) => {
      const scan = scans[index];
      if (!scan) return;

      const analysis =
        scan.menuAnalysis &&
        Number.isFinite(scan.menuAnalysis.percentage)
          ? scan.menuAnalysis
          : gsAnalyzeRecognizedMenu(
              scan.recognizedText || ""
            );

      const score = card.querySelector(".recall-score");

      if (score) {
        score.textContent =
          Number.isFinite(analysis.percentage)
            ? `${analysis.percentage}% POTENTIAL MATCH`
            : "Match unavailable";
      }

      // Preserve the analysis for the detail screen.
      if (
        !scan.menuAnalysis &&
        Number.isFinite(analysis.percentage)
      ) {
        scan.menuAnalysis = analysis;
      }
    });

    return result;
  };

  // END MENU SAVE -> RECALL FIX

 
  // ==========================================
  // RESTAURANT NAME + COLORED RECALL CARDS
  // ==========================================

  function gsDetectRestaurantName(ocrText) {
    const lines = String(ocrText || "")
      .split(/\r?\n/)
      .map(line => line.replace(/\s+/g, " ").trim())
      .filter(Boolean);

    const section =
      /\b(chef'?s? selection|appetizers?|starters?|entr[eé]es?|main courses?|desserts?|drinks?|beverages?|sides?|breakfast|brunch|lunch|dinner|specials?|our menu|food menu)\b/i;

    const generic =
      /\b(menu|restaurant|welcome|please|allergen|allergies|dietary|selection|course|kitchen hours|tax|prices?|sauce)\b/i;

    const firstSection = lines.findIndex(line =>
      section.test(line)
    );

    // Only infer names appearing before a menu section.
    if (firstSection <= 0) {
      return "Restaurant name unavailable";
    }

    const header = lines.slice(0, firstSection).slice(0, 5);

    for (const line of header) {
      const candidate = line
        .replace(/[^a-zA-ZÀ-ÿ0-9 &'’.-]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      const letters =
        candidate.match(/[a-zA-ZÀ-ÿ]/g) || [];

      const uppercase = letters.filter(letter =>
        letter === letter.toUpperCase()
      ).length;

      const words = candidate.split(/\s+/).filter(Boolean);

      if (
        letters.length >= 6 &&
        words.length >= 2 &&
        words.length <= 5 &&
        candidate.length <= 45 &&
        uppercase / letters.length >= 0.75 &&
        !generic.test(candidate) &&
        !/\d/.test(candidate)
      ) {
        return candidate
          .toLowerCase()
          .replace(/\b[a-zà-ÿ]/g, char =>
            char.toUpperCase()
          );
      }
    }

    return "Restaurant name unavailable";
  }

  // Save restaurant name with menu scan.
  const gsSaveBeforeRestaurantNames = saveCapturedMenu;

  saveCapturedMenu = function (...args) {
    const saved = gsSaveBeforeRestaurantNames(...args);

    if (!saved) return saved;

    try {
      const scans = getSavedMenuScans();

      if (scans.length) {
        const scan = scans[0];

        const text =
          gsBestMenuScan?.text ||
          scan.recognizedText ||
          gsMenuAudit.text ||
          "";

        let inferredName = gsDetectRestaurantName(text);


        const lettersOnly = inferredName.replace(
          /[^a-z]/gi, ""
        );

        if (
          lettersOnly.length < 5 ||
          !/[aeiouy]/i.test(lettersOnly)
        ) {
          inferredName = "Restaurant name unavailable";
        }


        // Let the user identify an unreadable restaurant.
        if (inferredName === "Restaurant name unavailable") {
          const entered = window.prompt(
            "Restaurant name not recognized. Enter the restaurant name:",
            ""
          );

          if (entered && entered.trim()) {
            inferredName = entered.trim().slice(0, 80);
          }
        }

        scan.name = inferredName;

        localStorage.setItem(
          MENU_SCAN_STORAGE_KEY,
          JSON.stringify(scans)
        );

        renderRecallList();
      }
    } catch (error) {
      console.warn(
        "Could not save restaurant name:",
        error
      );
    }

    return saved;
  };

  // Apply restaurant names and compatibility colors.
  const gsRecallBeforeRestaurantColors = renderRecallList;

  renderRecallList = function (...args) {
    const result =
      gsRecallBeforeRestaurantColors(...args);

    const scans = getSavedMenuScans();

    const cards = recallList.querySelectorAll(
      ".menu-photo-recall"
    );

    cards.forEach((card, index) => {
      const scan = scans[index];

      if (!scan) return;

      const name = card.querySelector(
        ".recall-restaurant-name"
      );

      const score = card.querySelector(
        ".recall-score"
      );

      const inferred = gsDetectRestaurantName(
        scan.recognizedText || ""
      );

      if (name) {
        name.textContent =
          scan.name && scan.name !== "Scanned Menu"
            ? scan.name
            : inferred;
      }

      const percent = scan.menuAnalysis?.percentage;

      const valid = Number.isFinite(percent);
      const good = valid && percent > 70;

      // Red = lower potential match.
      // Green = higher potential match.
      // Gray = unavailable.
      card.style.background = !valid
        ? "#e8e0e6"
        : good
          ? "#d9f5e5"
          : "#ffe1e5";

      card.style.borderLeft = `6px solid ${
        !valid
          ? "#808080"
          : good
            ? "#268653"
            : "#f2273f"
      }`;

      if (score) {
        score.textContent = valid
          ? `${percent}% POTENTIAL MATCH`
          : "Match unavailable";

        score.style.color = !valid
          ? "#454545"
          : good
            ? "#17663d"
            : "#a7142e";

        score.style.fontWeight = "800";
      }
    });

    return result;
  };

  // END RESTAURANT NAME + RECALL COLORS
 

  // ==========================================
  // SAVED MENU -> RESTAURANT-STYLE MEALS SCREEN
  // ==========================================

  let gsOpenedScan = null;
  let gsOpenedScanRestaurantIndex = -1;

  // Read the colors from the EXISTING result screen CSS.
  function gsExistingMatchColor(positive) {
    const screen = screens.result;
    const oldScreen = screen.className;
    const oldCard = resultCard.className;
    const oldIcon = resultIcon.className;
    const read = () => [
      getComputedStyle(resultCard).backgroundColor,
      getComputedStyle(screen).backgroundColor,
      getComputedStyle(resultIcon).color
    ];
    const meaningful = color =>
      color && color !== "transparent" &&
      !/rgba\([^)]*,\s*0\s*\)/.test(color);

    function sample(isPositive) {
      screen.classList.toggle("no-match", !isPositive);
      resultCard.classList.toggle("bad-match", !isPositive);
      resultCard.classList.toggle("positive-compatibility", isPositive);
      resultIcon.className = "ph result-icon " +
        (isPositive ? "ph-check-circle" : "ph-x-circle");
      return read();
    }

    const negative = sample(false);
    const affirmative = sample(true);
    screen.className = oldScreen;
    resultCard.className = oldCard;
    resultIcon.className = oldIcon;

    const desired = positive ? affirmative : negative;
    const other = positive ? negative : affirmative;
    const contrasting = desired.find((value, index) =>
      meaningful(value) && value !== other[index]
    );
    return contrasting || desired.find(meaningful) ||
      (positive ? "#268653" : "#f2273f");
  }

  // Save selected profiles with new menu scans.
  const gsSaveWithProfiles = saveCapturedMenu;
  saveCapturedMenu = function (...args) {
    const success = gsSaveWithProfiles(...args);
    if (success) {
      try {
        const scans = getSavedMenuScans();
        if (scans[0]) {
          scans[0].profileNames = selectedUsers().map(u => u.name);
          localStorage.setItem(MENU_SCAN_STORAGE_KEY, JSON.stringify(scans));
        }
        renderRecallList();
      } catch (error) {
        console.warn("Could not save scan profiles", error);
      }
    }
    return success;
  };

  // Match saved-menu card colors to the existing result screen.
  const gsRenderRecallWithResultColors = renderRecallList;
  renderRecallList = function (...args) {
    const result = gsRenderRecallWithResultColors(...args);
    const scans = getSavedMenuScans();

    recallList.querySelectorAll(".menu-photo-recall").forEach((card, i) => {
      const scan = scans[i];
      if (!scan) return;

      const percent = scan.menuAnalysis?.percentage;
      const valid = Number.isFinite(percent);
      const color = valid
        ? gsExistingMatchColor(percent > 70)
        : "#808080";

      card.style.backgroundColor = color;
      card.style.borderLeft = `6px solid ${color}`;
      card.style.color = "#111";

      const title = card.querySelector(".recall-restaurant-name");
      const score = card.querySelector(".recall-score");

      if (title) title.style.color = "#111";

      if (score) {
        score.style.color = "#111";
        score.textContent = valid
          ? `${percent}% POTENTIAL MATCH`
          : "Match unavailable";
      }
    });

    return result;
  };

  function gsOpenSavedMenuAsRestaurant(scan) {
    if (!scan) return;

    const analysis = scan.menuAnalysis;

    if (!Array.isArray(analysis?.items) || !analysis.items.length) {
      // Older scans without dish data still open their photo.
      openMenuResults(scan.photo, true);
      return;
    }

    gsOpenedScan = scan;

    const storedProfiles = scan.profileNames;

    if (Array.isArray(storedProfiles) && storedProfiles.length) {
      users.forEach(u => {
        u.selected = storedProfiles.includes(u.name);
      });
    }

    if (!selectedUsers().length) users[0].selected = true;

    state.activeUser = 0;
    state.profileMenuOpen = false;

    const meals = analysis.items.map(dish => {
      const text = `${dish.name} ${dish.description || ""}`
        .replace(
          /\bvegan\s+(chicken|cheese|beef|fish)\b/gi,
          "plant substitute"
        )
        .replace(
          /\bcoconut milk\b/gi,
          "coconut beverage"
        );

      const meal = {
        name: dish.name,
        model: null,
        scanDescription: dish.description || "",
        ingredients: []
      };

      
for (const filter of Object.keys(gsScreeningPatterns)) {
  meal[filter] =
    Boolean(String(dish.description || "").trim()) &&
    dish.needsVerification !== true &&
    !gsScreeningPatterns[filter].test(text);
}


      return meal;
    });

    const entry = {
      name: scan.name && scan.name !== "Scanned Menu"
        ? scan.name
        : "Scanned Restaurant Menu",
      meals,
      scannedMenu: true
    };

    if (gsOpenedScanRestaurantIndex < 0) {
      gsOpenedScanRestaurantIndex = restaurants.length;
      restaurants.push(entry);
    } else {
      restaurants[gsOpenedScanRestaurantIndex] = entry;
    }

    state.restaurant = gsOpenedScanRestaurantIndex;

    showScreen("menu");
    renderMenu();
  }

  // Open the restaurant-style screen instead of the saved photo.
  recallList.addEventListener("click", event => {
    const card = event.target.closest(".menu-photo-recall");

    if (!card || !recallList.contains(card)) return;

    const cards = [
      ...recallList.querySelectorAll(".menu-photo-recall")
    ];

    const scan = getSavedMenuScans()[cards.indexOf(card)];

    if (!scan) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    gsOpenSavedMenuAsRestaurant(scan);
  }, true);

  // Reuse the existing meals screen with scanned descriptions.
  const gsRenderMenuBeforeSavedScan = renderMenu;

  renderMenu = function (...args) {
    const result = gsRenderMenuBeforeSavedScan(...args);

    if (
      state.restaurant !== gsOpenedScanRestaurantIndex ||
      !gsOpenedScan
    ) {
      return result;
    }

    const analysis = gsOpenedScan.menuAnalysis;

    let notice = screens.menu.querySelector(
      "#gs-saved-scan-notice"
    );

    if (!notice) {
      notice = document.createElement("p");
      notice.id = "gs-saved-scan-notice";

      notice.style.cssText = `
        margin: 12px 18px;
        color: #555;
        font-size: 13px;
        line-height: 1.5;
      `;

      menuGrid.before(notice);
    }

    notice.textContent =
      (Number.isFinite(analysis?.percentage)
        ? `${analysis.percentage}% potential match. `
        : "Match unavailable. ") +
      "Only items with no detected conflict are shown for " +
      "the active profile. Ingredients and cross-contact " +
      "are unverified.";

    const dishMap = new Map(
      (analysis?.items || []).map(d => [d.name, d])
    );

    menuGrid.querySelectorAll(".meal-card").forEach(card => {
      const dish = dishMap.get(
        card.querySelector(".meal-name")?.textContent.trim()
      );

      if (!dish) return;

      const detail = document.createElement("p");

      detail.textContent =
        dish.description || "Ingredients not listed on menu";

      detail.style.cssText = `
        padding: 8px 12px;
        font-size: 12px;
        line-height: 1.4;
        color: #555;
      `;

      card.append(detail);
    });


    // Display other recognized dishes separately.
    // These are NOT confirmed compatible meals.
    const displayed = new Set(
      [...menuGrid.querySelectorAll(".meal-name")]
        .map(node => node.textContent.trim())
    );

    const otherDishes = (analysis?.items || []).filter(
      dish => !displayed.has(dish.name)
    );

    if (otherDishes.length) {
      const heading = document.createElement("h3");
      heading.textContent =
        "Other recognized dishes · Verify before ordering";

      heading.style.cssText =
        "grid-column:1/-1;font-size:16px;" +
        "color:#591536;margin:12px 4px 2px";

      menuGrid.appendChild(heading);

      otherDishes.forEach(dish => {
        const card = document.createElement("div");
        card.className = "gs-scanned-review-card";

        card.style.cssText =
          "background:#fff;border:1px solid #d3c3cc;" +
          "border-radius:16px;padding:16px;" +
          "box-shadow:0 3px 10px #00000010;" +
          "display:flex;flex-direction:column;gap:6px";

        const name = document.createElement("strong");
        name.textContent = dish.name;

        const description = document.createElement("p");
        description.textContent =
          dish.description ||
          "Ingredient description not recognized";

        description.style.cssText =
          "margin:0;font-size:13px;line-height:1.4";

        const status = document.createElement("small");

        status.textContent = dish.needsVerification
          ? "Needs ingredient verification"
          : dish.conflicts?.length
            ? "Potential conflict for: " +
              dish.conflicts.join(", ")
            : "Not a confirmed compatible meal";

        status.style.cssText =
          "color:#8b315d;font-weight:700";

        card.append(name, description, status);
        menuGrid.appendChild(card);
      });
    }

    return result;
    
  };

  // Back arrow returns to Recall instead of restarting a scan.
  
  // Back from scanned meals returns to the camera.
  screens.menu.addEventListener("click", event => {
    if (
      state.restaurant !== gsOpenedScanRestaurantIndex ||
      !gsOpenedScan
    ) return;

    const back = event.target.closest(".gs-global-back");
    if (!back) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    state.flowVersion++;
    state.selectedScanType = "menu";
    gsOpenedScan = null;

    showScreen("menuScanner");
    startMenuCamera();
  }, true);


  // END SAVED MENU -> RESTAURANT-STYLE SCREEN

  // ==========================================
  // MATCH-SCREEN COLORS + NO-3D PLACEHOLDERS
  // ==========================================

  // Sample the actual styles used by the existing match screen.
  function gsSampleResultTheme(positive) {
    const screen = screens.result;
    const previousScreenClass = screen.className;
    const previousCardClass = resultCard.className;
    const previousIconClass = resultIcon.className;

    try {
      screen.classList.toggle("no-match", !positive);
      resultCard.classList.toggle("bad-match", !positive);
      resultIcon.className = "ph result-icon " +
        (positive ? "ph-check-circle" : "ph-x-circle");

      const candidates = [resultCard, screen, resultIcon];

      return candidates.map(element => {
        const style = getComputedStyle(element);
        const before = getComputedStyle(element, "::before");

        return [
          { background: style.backgroundImage, type: "image" },
          { background: style.backgroundColor, type: "color" },
          { background: before.backgroundImage, type: "image" },
          { background: before.backgroundColor, type: "color" },
          { background: style.color, type: "text" }
        ];
      }).flat();

    } finally {
      screen.className = previousScreenClass;
      resultCard.className = previousCardClass;
      resultIcon.className = previousIconClass;
    }
  }

  function gsGetMatchingResultBackground(isPositive) {
    const yes = gsSampleResultTheme(true);
    const no = gsSampleResultTheme(false);
    const wanted = isPositive ? yes : no;
    const types = ["color", "image", "text"];

    for (const type of types) {
      for (let i = 0; i < wanted.length; i++) {
        const item = wanted[i];

        if (
          item.type !== type ||
          item.background === no[i]?.background &&
          item.background === yes[i]?.background
        ) continue;

        if (
          !item.background ||
          item.background === "none" ||
          item.background === "transparent" ||
          item.background === "rgba(0, 0, 0, 0)"
        ) continue;

        return item.background;
      }
    }

    return null;
  }

  const gsRecallBeforeExactResultColors = renderRecallList;

  renderRecallList = function (...args) {
    const output = gsRecallBeforeExactResultColors(...args);
    const scans = getSavedMenuScans();

    const red = gsGetMatchingResultBackground(false);
    const green = gsGetMatchingResultBackground(true);

    recallList.querySelectorAll(".menu-photo-recall")
      .forEach((card, index) => {

        const score = scans[index]?.menuAnalysis?.percentage;

        if (!Number.isFinite(score)) return;

        const shade = score > 70 ? green : red;
        if (!shade) return;

        card.style.background = shade;
        card.style.borderLeft = "0";
        card.style.color = "#111";

        card.querySelectorAll(
          ".recall-score, .recall-restaurant-name"
        ).forEach(label => {
          label.style.color = "#111";
        });
      });

    return output;
  };

  // ==========================================
  // PHOTO PLACEHOLDER FOR MISSING GLB MODELS
  // ==========================================

  const gsNoModelPhoto =
    BASE + "pexels-asphotography-172491.jpg";

  const gsRenderMenuBeforeNoModelPhotos = renderMenu;

  renderMenu = function (...args) {
    const output = gsRenderMenuBeforeNoModelPhotos(...args);

    const restaurant = restaurants[state.restaurant];
    if (!restaurant) return output;

    menuGrid.querySelectorAll(".meal-card")
      .forEach(card => {

        const mealName = card
          .querySelector(".meal-name")
          ?.textContent.trim();

        const meal = restaurant.meals.find(
          item => item.name === mealName
        );

        // Preserve every meal with an existing 3D model.
        if (!meal || meal.model) return;

        const picture = card.querySelector(".meal-picture");
        if (!picture) return;

        picture.replaceChildren();

        picture.style.position = "relative";
        picture.style.overflow = "hidden";
        picture.style.minHeight = "145px";
        picture.style.background = "#e8e8e8";

        const photo = document.createElement("img");

        photo.src = gsNoModelPhoto;
        photo.alt = "";
        photo.loading = "lazy";

        photo.style.cssText = `
          display: block;
          width: 100%;
          height: 100%;
          min-height: 145px;
          object-fit: cover;
        `;

        const message = document.createElement("div");

        message.textContent =
          "No 3D model currently available";

        message.style.cssText = `
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 14px;
          text-align: center;
          background: rgba(0,0,0,.56);
          color: #fff;
          font-size: 14px;
          font-weight: 700;
          line-height: 1.3;
          pointer-events: none;
        `;

        picture.append(photo, message);
      });

    return output;
  };

  // END MATCH-SCREEN COLORS + NO-3D PLACEHOLDERS

  // ==========================================
  // REVIEW SAVED MENU DISH NAMES
  // ==========================================

  function gsReviewSavedMenu() {
    if (!gsOpenedScan) return;

    const scan = gsOpenedScan;
    const existing = scan.menuAnalysis?.items || [];

    const startingText = existing.map(item =>
      item.name + " | " + (item.description || "")
    ).join("\n");

    const edited = window.prompt(
      "Correct the dishes using one line per meal:\n" +
      "DISH NAME | INGREDIENT DESCRIPTION\n\n" +
      "Please include the ingredients shown on the menu.",
      startingText
    );

    if (edited === null) return;

    const rows = edited.split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean);

    const profiles = selectedUsers();

    const items = rows.map(line => {
      const separator = line.indexOf("|");

      const name = (
        separator < 0
          ? line
          : line.slice(0, separator)
      ).trim();

      const description = (
        separator < 0
          ? ""
          : line.slice(separator + 1)
      ).trim();

      const combined = (name + " " + description)
        .replace(
          /\bvegan\s+(chicken|cheese|beef|fish)\b/gi,
          "plant substitute"
        )
        .replace(
          /\bcoconut milk\b/gi,
          "coconut beverage"
        );

      const conflicts = profiles
        .filter(user =>
          user.filters.some(filter =>
            gsScreeningPatterns[filter]?.test(combined)
          )
        )
        .map(user => user.name);

      return {
        name,
        description,
        conflicts,
        potentialMatch: conflicts.length === 0,
        needsVerification: !description
      };
    }).filter(item => item.name.length >= 3);

    const complete = items.length >= 2 &&
      items.every(item => !item.needsVerification);

    const unflagged = items.filter(item =>
      item.potentialMatch
    ).length;

    const percentage = complete
      ? Math.round(100 * unflagged / items.length)
      : null;

    scan.menuAnalysis = {
      percentage,
      count: items.length,
      flagged: items.length - unflagged,
      items,
      note: complete
        ? `${unflagged} of ${items.length} recognized dishes ` +
          "have no detected conflicts. Ingredients and " +
          "cross-contact remain unverified."
        : "Enter descriptions for every dish before " +
          "calculating the potential match."
    };

    scan.recognizedText = items.map(item =>
      item.name.toUpperCase() + "\n" + item.description
    ).join("\n");

    scan.menuReviewed = true;

    try {
      const saved = getSavedMenuScans();
      const index = saved.findIndex(item =>
        item.id === scan.id
      );

      if (index >= 0) {
        saved[index] = scan;

        localStorage.setItem(
          MENU_SCAN_STORAGE_KEY,
          JSON.stringify(saved)
        );
      }
    } catch (error) {
      console.warn("Could not save menu corrections:", error);
    }

    gsOpenSavedMenuAsRestaurant(scan);
  }

  // Disable the manual menu review popup.
gsReviewSavedMenu = function () {
  return;
};

  // Add the review button to the existing meals screen.
  const gsRenderBeforeOCRReview = renderMenu;

  renderMenu = function (...args) {
    const result = gsRenderBeforeOCRReview(...args);

    if (
      state.restaurant !== gsOpenedScanRestaurantIndex ||
      !gsOpenedScan
    ) {
      return result;
    }

    const notice = screens.menu.querySelector(
      "#gs-saved-scan-notice"
    );

    if (notice) {
      // Clear misleading scores until the text is reviewed.
      if (!gsOpenedScan.menuReviewed) {
        notice.firstChild.textContent =
          "OCR dish names are unverified. " +
          "Review the menu text before relying on " +
          "the compatibility estimate. ";
      }

      let button = screens.menu.querySelector(
        "#gs-review-menu-button"
      );

      if (!button) {
        button = document.createElement("button");
        button.id = "gs-review-menu-button";
        button.type = "button";
        button.textContent = "REVIEW MENU TEXT";
button.hidden = true;

        button.style.cssText = `
          display: inline-block;
          margin: 8px 0;
          padding: 10px 14px;
          background: #53142f;
          color: white;
          border: 0;
          font-weight: 700;
          cursor: pointer;
        `;

        button.addEventListener(
          "click",
          gsReviewSavedMenu
        );

        // Manual review button disabled.
      }
    }

    // Hide broken-image icons when the placeholder
    // photo has not been uploaded successfully.
    menuGrid.querySelectorAll(".meal-picture img")
      .forEach(img => {
        if (img.src.includes(
          "pexels-asphotography-172491.jpg"
        )) {
          img.addEventListener("error", () => {
            img.style.display = "none";
          }, { once: true });
        }
      });

    return result;
  };

  // END OCR MENU REVIEW

  // ==========================================
  
  // ==========================================
  // FINAL PHOTO OCR V2: ISOLATED + CONSERVATIVE
  // ==========================================

  function gsPhotoLines(data) {
    const lines = [];

    for (const block of data?.blocks || []) {
      for (const paragraph of block.paragraphs || []) {
        for (const line of paragraph.lines || []) {
          const words = (line.words || []).filter(
            w => w.text?.trim()
          );

          if (!words.length) continue;

          const text = words
            .map(w => w.text)
            .join(" ")
            .replace(/\s+/g, " ")
            .trim();

          const conf = words
            .map(w => Number(w.confidence))
            .filter(Number.isFinite);

          const boxes = words
            .map(w => w.bbox)
            .filter(Boolean);

          if (!boxes.length) continue;

          lines.push({
            text,
            confidence: conf.length
              ? conf.reduce((a, b) => a + b, 0) /
                conf.length
              : 0,
            x: Math.min(...boxes.map(b => b.x0)),
            y: Math.min(...boxes.map(b => b.y0)),
            bottom: Math.max(...boxes.map(b => b.y1)),
            height:
              Math.max(...boxes.map(b => b.y1)) -
              Math.min(...boxes.map(b => b.y0))
          });
        }
      }
    }

    return lines.sort(
      (a, b) => a.y - b.y || a.x - b.x
    );
  }

  function gsExtractPhotoDishes(lines) {
    const ignored =
      /^(?:menu|our menu|chef'?s? selection|maison sauce|starters?|appetizers?|entr[eé]es?|mains?|desserts?|sides?|drinks?|beverages?|specials?|please inform|dietary restrictions|allergies|prices?|taxes|gratuity)(?:\b|\s|$)/i;

    const priced =
      /(?:\s|^)(?:\$\s*)?\d{1,3}(?:[.,]\d{2})?\s*$/;

    const clean = s =>
      s.replace(priced, "")
        .replace(/[.·•\s]+$/, "")
        .trim();

    const heights = lines
      .filter(l => l.confidence >= 55)
      .map(l => l.height)
      .sort((a, b) => a - b);

    const median =
      heights[Math.floor(heights.length / 2)] || 14;

    const dishes = [];
    let current = null;

    for (const line of lines) {
      const title = clean(line.text);

      const letters =
        title.match(/[A-Za-zÀ-ÿ]/g) || [];

      const words = title
        .split(/\s+/)
        .filter(Boolean);

      const upperRatio = letters.length
        ? letters.filter(c =>
            c === c.toUpperCase()
          ).length / letters.length
        : 0;

      const isSection =
        ignored.test(title) ||
        /^(?:please|ask your server|all prices)/i.test(title);

      if (isSection) {
        if (current && /^please\b/i.test(title)) {
          current = null;
        }
        continue;
      }

      const plausible =
        letters.length >= 7 &&
        title.length <= 90 &&
        words.length <= 12 &&
        (title.match(/[aeiouàèéêëîïôùûüy]/gi) || [])
          .length >= 2 &&
        !/[^A-Za-zÀ-ÿ0-9&'’()\-,.\/ ]/.test(title);

      const highConfidence =
        line.confidence >= 68;

      const looksTitle =
        upperRatio >= 0.80 ||
        (
          priced.test(line.text) &&
          words.length <= 10
        ) ||
        (
          line.height > median * 1.35 &&
          words.length <= 8
        );

      if (
        plausible &&
        highConfidence &&
        looksTitle
      ) {
        if (current) dishes.push(current);

        current = {
          name: title,
          description: [],
          titleConfidence: line.confidence,
          y: line.y
        };

      } else if (
        current &&
        line.confidence >= 52 &&
        title.length >= 6
      ) {
        current.description.push(title);
      }
    }

    if (current) dishes.push(current);

    const seen = new Set();

    return dishes.filter(d => {
      const key = d.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

      if (seen.has(key)) return false;

      seen.add(key);
      return true;
    });
  }

  function gsScorePhotoDishes(dishes) {
    const profiles = selectedUsers();

    const items = dishes.map(d => {
      const description = d.description.join(" ");

      const phrase = (
        d.name + " " + description
      )
        .replace(
          /\bvegan\s+(chicken|cheese|beef|fish)\b/gi,
          "plant substitute"
        )
        .replace(
          /\bcoconut milk\b/gi,
          "coconut beverage"
        );

      const conflicts = profiles
        .filter(p =>
          (p.filters || []).some(f =>
            gsScreeningPatterns[f]?.test(phrase)
          )
        )
        .map(p => p.name);

      return {
        name: d.name,
        description,
        conflicts,
        potentialMatch: conflicts.length === 0,
        needsVerification:
          !description || d.titleConfidence < 68
      };
    });

    const sufficient =
      items.length >= 2 &&
      profiles.length > 0 &&
      profiles.every(p =>
        !p.requiresVerification &&
        p.filters?.length &&
        p.filters.every(f =>
          gsScreeningPatterns[f]
        )
      ) &&
      items.every(i => !i.needsVerification);

    const unflagged = items.filter(
      i => i.potentialMatch
    ).length;

    return {
      percentage: sufficient
        ? Math.round(
            100 * unflagged / items.length
          )
        : null,

      count: items.length,
      flagged: items.length - unflagged,
      items,

      note: sufficient
        ? `${unflagged} of ${items.length} recognized dishes have no detected conflicts. Ingredients and cross-contact remain unverified.`
        : "Some menu items could not be read confidently. Match unavailable; try a clearer photo."
    };
  }

  async function gsScanStillPhoto(source) {
    // Use a separate OCR worker for the final photo.
    const worker =
      await window.Tesseract.createWorker("eng");

    const canvas =
      document.createElement("canvas");

    const ctx = canvas.getContext("2d", {
      willReadFrequently: true
    });

    if (!ctx) {
      await worker.terminate();
      throw new Error("Canvas unavailable");
    }

    const factor = Math.min(
      2,
      2200 / source.width
    );

    canvas.width = Math.round(
      source.width * factor
    );

    canvas.height = Math.round(
      source.height * factor
    );

    
ctx.drawImage(
  source,
  0,
  0,
  canvas.width,
  canvas.height
);


    const original = ctx.getImageData(
      0,
      0,
      canvas.width,
      canvas.height
    );

    const candidates = [];

    try {
      for (const mode of [
        "color",
        "grayscale",
        "invert"
      ]) {
        ctx.putImageData(original, 0, 0);

        if (mode !== "color") {
          const copy = new ImageData(
            new Uint8ClampedArray(original.data),
            canvas.width,
            canvas.height
          );

          for (
            let i = 0;
            i < copy.data.length;
            i += 4
          ) {
            const v =
              0.299 * copy.data[i] +
              0.587 * copy.data[i + 1] +
              0.114 * copy.data[i + 2];

            const contrast = Math.max(
              0,
              Math.min(
                255,
                (v - 128) * 1.15 + 128
              )
            );

            const next = mode === "invert"
              ? 255 - contrast
              : contrast;

            copy.data[i] = next;
            copy.data[i + 1] = next;
            copy.data[i + 2] = next;
          }

          ctx.putImageData(copy, 0, 0);
        }

        await worker.setParameters({
          tessedit_pageseg_mode:
            mode === "color" ? "3" : "11"
        });

        const result = await worker.recognize(
          canvas,
          {},
          {
            text: true,
            blocks: true
          }
        );

        const lines =
          gsPhotoLines(result.data);

        const dishes =
          gsExtractPhotoDishes(lines);

        const analysis =
          gsScorePhotoDishes(dishes);

        const average = lines.length
          ? lines.reduce(
              (s, l) => s + l.confidence,
              0
            ) / lines.length
          : 0;

        candidates.push({
          text:
            result.data.text ||
            lines.map(l => l.text).join("\n"),

          analysis,
          dishes,

          // Map OCR boxes to the original photo.
          words: getOCRWords(result.data)
            .filter(w => w?.bbox && w?.text)
            .map(w => ({
              text: w.text,
              bbox: {
                x0: w.bbox.x0 * source.width / canvas.width,
                x1: w.bbox.x1 * source.width / canvas.width,
                y0: w.bbox.y0 * source.height / canvas.height,
                y1: w.bbox.y1 * source.height / canvas.height
              }
            })),


          quality:
            average +
            Math.min(lines.length, 30) +
            dishes.filter(
              d => d.description.length
            ).length * 12 -
            dishes.filter(
              d => !d.description.length
            ).length * 15
        });
      }

    } finally {
      await worker.terminate();
    }

    // Reward dish headings confirmed in
    // more than one image-processing pass.
    const normalize = s =>
      s.toLowerCase()
        .replace(/[^a-z0-9à-ÿ]/g, "");

    for (const candidate of candidates) {
      const others = candidates.filter(
        c => c !== candidate
      );

      const agreed = candidate.dishes.filter(
        d => others.some(other =>
          other.dishes.some(e =>
            normalize(e.name) ===
            normalize(d.name)
          )
        )
      ).length;

      candidate.quality += agreed * 30;
    }

    candidates.sort(
      (a, b) => b.quality - a.quality
    );

    const best = candidates[0];

    if (!best) {
      return {
        text: "",
        analysis: gsScorePhotoDishes([])
      };
    }

    // Don't calculate a numeric score
    // when OCR passes disagree completely.
    const agreement = best.dishes.filter(
      d => candidates.slice(1).some(other =>
        other.dishes.some(e =>
          normalize(e.name) ===
          normalize(d.name)
        )
      )
    ).length;

    if (agreement < 2) {
      best.analysis.percentage = null;

      best.analysis.note =
        "Menu text could not be confirmed across OCR passes. Try better lighting or a steadier image.";
    }

    return best;
  }

  // ==========================================
  // REPLACE FINAL SAVE BUTTON BEHAVIOR
  // ==========================================

 
  // ==========================================
  // TWO-STEP MENU PHOTO REVIEW AND SAVE
  // ==========================================

  let gsReviewRawMenuCanvas = null;
  let gsReviewLiveBackup = null;

  function gsDrawReviewFlags(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const overlayRect =
      menuARFlagLayer.getBoundingClientRect();

    const bounds = getMenuVideoBounds(
      canvas.width,
      canvas.height
    );

    if (!bounds.scale) return;

    const unit = 1 / bounds.scale;

    const badges = [
      ...menuARFlagLayer.querySelectorAll(
        ".menu-ar-warning"
      )
    ];

    for (const badge of badges) {
      if (
        getComputedStyle(badge).visibility === "hidden"
      ) continue;

      const rect = badge.getBoundingClientRect();

      if (!rect.width || !rect.height) continue;

      const x =
        (rect.left - overlayRect.left - bounds.left) *
        unit;

      const y =
        (rect.top - overlayRect.top - bounds.top) *
        unit;

      const w = rect.width * unit;
      const h = rect.height * unit;

      // Dark badge background.
      ctx.fillStyle = "rgba(15,15,15,0.9)";
      ctx.beginPath();

      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(x, y, w, h, 10 * unit);
      } else {
        ctx.rect(x, y, w, h);
      }

      ctx.fill();

      // White flagpole.
      ctx.fillStyle = "white";
      ctx.fillRect(
        x + 9 * unit,
        y + 6 * unit,
        2 * unit,
        22 * unit
      );

      // Red warning flag.
      ctx.fillStyle = "#f2273f";
      ctx.beginPath();
      ctx.moveTo(x + 11 * unit, y + 6 * unit);
      ctx.lineTo(x + 27 * unit, y + 6 * unit);
      ctx.lineTo(x + 23 * unit, y + 13 * unit);
      ctx.lineTo(x + 27 * unit, y + 20 * unit);
      ctx.lineTo(x + 11 * unit, y + 20 * unit);
      ctx.closePath();
      ctx.fill();

     
      // Draw the affected users' circular profile pictures.
      const photos = [...badge.querySelectorAll("img")]
        .filter(img => img.complete && img.naturalWidth > 0);

      const count = photos.length;

      if (count) {
        const availableWidth = Math.max(20, w / unit - 36);
        const size = Math.min(
          27,
          availableWidth / (1 + 0.6 * (count - 1))
        );

        const step = size * 0.6;
        const totalWidth = size + step * (count - 1);
        const startX = x + w - (6 + totalWidth) * unit;

        photos.forEach((photo, index) => {
          const px = startX + index * step * unit;
          const py = y + (h - size * unit) / 2;
          const radius = size * unit / 2;

          ctx.save();
          ctx.beginPath();
          ctx.arc(
            px + radius,
            py + radius,
            radius,
            0,
            Math.PI * 2
          );
          ctx.clip();

          ctx.drawImage(
            photo,
            px,
            py,
            size * unit,
            size * unit
          );

          ctx.restore();

          ctx.beginPath();
          ctx.arc(
            px + radius,
            py + radius,
            radius,
            0,
            Math.PI * 2
          );
          ctx.strokeStyle = "white";
          ctx.lineWidth = 2 * unit;
          ctx.stroke();
        });
      }
    }
  }

  // STEP 1: TAKE A PICTURE

  captureMenuButton.addEventListener(
    "click",
    event => {
      if (
        state.screen !== "menuScanner" ||
        !menuCameraStream ||
        !menuCameraVideo.videoWidth ||
        !menuCameraVideo.videoHeight ||
        captureMenuButton.disabled
      ) return;

      event.preventDefault();
      event.stopImmediatePropagation();

      // Capture an unmarked image for accurate OCR.
      const raw = document.createElement("canvas");

      raw.width = menuCameraVideo.videoWidth;
      raw.height = menuCameraVideo.videoHeight;

      const rawCtx = raw.getContext("2d");
      const previewCtx =
        menuCaptureCanvas.getContext("2d");

      if (!rawCtx || !previewCtx) return;

      rawCtx.drawImage(
        menuCameraVideo,
        0,
        0,
        raw.width,
        raw.height
      );

      // Create the photograph users will see and save.
      menuCaptureCanvas.width = raw.width;
      menuCaptureCanvas.height = raw.height;

      previewCtx.drawImage(raw, 0, 0);

      // Add visible red flags before the camera stops.
      gsDrawReviewFlags(menuCaptureCanvas);

      capturedMenuPhoto = createMenuPhotoDataURL(
        menuCaptureCanvas,
        1100,
        0.82
      );

      if (!capturedMenuPhoto) return;

      gsReviewRawMenuCanvas = raw;

      gsReviewLiveBackup =
        Number.isFinite(
          gsBestMenuScan?.analysis?.percentage
        ) &&
        gsBestMenuScan.analysis.count >= 2
          ? JSON.parse(JSON.stringify(gsBestMenuScan))
          : null;

      menuPhotoCaptured = true;

      // Existing camera cleanup remains unchanged.
      stopMenuCamera();

      menuCameraVideo.hidden = true;
      menuCaptureCanvas.hidden = false;

     
      // Analyze automatically after capture.
      openMenuResults(capturedMenuPhoto, false);

      saveMenuResultsButton.disabled = false;
      saveMenuResultsButton.textContent = "ANALYZING MENU";

      saveMenuResultsButton.click();
      showScreen("loading");

    },
    true
  );

  // STEP 2: FIND COMPATIBILITY AND SAVE


  async function gsRetakeUnreadableScan(words, message) {
    // Save an unreadable photo for reference.
    try {
      if (
        words.length &&
        gsReviewRawMenuCanvas &&
        gsPaintCapturedPhotoFlags(
          words,
          gsReviewRawMenuCanvas
        )
      ) {
        capturedMenuPhoto = createMenuPhotoDataURL(
          menuCaptureCanvas, 1100, 0.82
        );
      }

      if (capturedMenuPhoto) {
        const entry = {
          id: Date.now(),
          name: "Menu photo · Needs rescan",
          photo: capturedMenuPhoto,
          savedAt: new Date().toISOString(),
          recognizedText: gsBestMenuScan?.text || "",
          potentialWarnings: lastDetectedMenuWarnings || [],
          menuAnalysis: {
            percentage: null,
            count: 0,
            items: [],
            note: "Could not calculate a potential match"
          },
          profileNames: selectedUsers().map(user => user.name),
          analyzed: false
        };

        localStorage.setItem(
          MENU_SCAN_STORAGE_KEY,
          JSON.stringify(
            [entry, ...getSavedMenuScans()].slice(0, 5)
          )
        );

        renderRecallList();
      }
    } catch (error) {
      console.warn("Could not save photo:", error);
    }

    gsReviewRawMenuCanvas = null;
    state.flowVersion++;

    showScreen("menuScanner");
    await startMenuCamera();

    if (
      state.screen === "menuScanner" &&
      menuCameraStream
    ) {
      menuCameraStatus.textContent = message;
    }
  }


  saveMenuResultsButton.addEventListener(
    "click",
    async event => {
      if (
        state.screen !== "menuResults" ||
        state.menuResultFromRecall ||
        !menuPhotoCaptured ||
        !gsReviewRawMenuCanvas
      ) return;

      event.preventDefault();
      event.stopImmediatePropagation();

      saveMenuResultsButton.disabled = true;

      menuSaveStatus.textContent =
        "Checking compatibility and saving...";

        gsBestMenuScan = null;
        let gsPhotoWords = [];

      try {
        const recognized = await gsScanStillPhoto(
          gsReviewRawMenuCanvas
        );

       
        if (!["menuResults", "loading"].includes(state.screen)) return;

gsPhotoWords = Array.isArray(recognized.words)
  ? recognized.words
  : [];

gsBestMenuScan = {

          text: recognized.text,
          analysis: recognized.analysis,
          warnings: (
            recognized.analysis?.items || []
          )
            .filter(item => item.conflicts.length)
            .map(item => ({
              word: item.name,
              profiles: item.conflicts
            }))
        };

      } catch (error) {
        console.warn("Final menu OCR:", error);

        gsBestMenuScan = {
          text: "",
          analysis: gsScorePhotoDishes([]),
          warnings: []
        };
      }

      // Save only when the captured photo produces
      // a sufficiently verified compatibility result.
      const photoAnalysis = gsBestMenuScan?.analysis;

      const readableMenu =
        Number.isFinite(photoAnalysis?.percentage) &&
        photoAnalysis.count >= 2 &&
        Array.isArray(photoAnalysis.items) &&
        photoAnalysis.items.length >= 2 &&
        photoAnalysis.items.every(item =>
          item.name?.trim() &&
          item.description?.trim() &&
          !item.needsVerification
        );

      
      // Recognize numbered menus as well as ordinary dish headings.
      const numberedDishes = [];
      let currentDish = null;

      for (const raw of String(
        gsBestMenuScan?.text || ""
      ).split(/\r?\n/)) {
        const line = raw.replace(/\s+/g, " ").trim();
        if (!line) continue;

        const heading = line.match(
          /^\d{1,2}\s*[/.)-]\s*([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9&, '’().-]{4,75})$/
        );

        if (heading) {
          if (currentDish) numberedDishes.push(currentDish);

          currentDish = {
            name: heading[1].trim(),
            description: [],
            titleConfidence: 75
          };
        } else if (currentDish && line.length >= 6) {
          currentDish.description.push(line);
        }
      }

      if (currentDish) numberedDishes.push(currentDish);

      const numberedAnalysis =
        gsScorePhotoDishes(numberedDishes);

      const textAnalysis = gsAnalyzeRecognizedMenu(
        gsBestMenuScan?.text || ""
      );

      // Keep the analysis recognizing the most dishes.
      const analysis = [
        gsBestMenuScan?.analysis,
        numberedAnalysis,
        textAnalysis
      ]
        .filter(Boolean)
        .sort((a, b) => b.count - a.count)[0];

      gsBestMenuScan.analysis = analysis;

     
      
if (!analysis?.items?.length) {
  const backup = gsReviewLiveBackup;

  if (
    Number.isFinite(backup?.analysis?.percentage) &&
    backup.analysis.items?.length >= 2
  ) {
    Object.assign(analysis, backup.analysis);
    gsBestMenuScan.text ||= backup.text;
    gsBestMenuScan.warnings ||= backup.warnings;
  } else {
    await gsRetakeUnreadableScan(
      gsPhotoWords,
      "Menu unreadable. Try a clearer photo."
    );
    return;
  }
}



      // Incomplete ingredients mean unknown, not safe.
      analysis.items = analysis.items.map(item => ({
        ...item,
        needsVerification:
          item.needsVerification === true ||
          !String(item.description || "").trim(),
        potentialMatch:
          item.potentialMatch === true &&
          item.needsVerification !== true &&
          Boolean(String(item.description || "").trim())
      }));

      const screenable = analysis.items.filter(
        item => !item.needsVerification
      );

      const profilesCanBeScreened =
        selectedUsers().length > 0 &&
        selectedUsers().every(user =>
          !user.requiresVerification &&
          user.filters?.length &&
          user.filters.every(
            filter => gsScreeningPatterns[filter]
          )
        );

      analysis.percentage =
        screenable.length >= 2 && profilesCanBeScreened
          ? Math.round(
              100 * screenable.filter(
                item => item.potentialMatch
              ).length / analysis.items.length
            )
          : null;


      
if (!Number.isFinite(analysis.percentage)) {
  const backup = gsReviewLiveBackup;

  if (
    Number.isFinite(backup?.analysis?.percentage) &&
    backup.analysis.items?.length >= 2
  ) {
    Object.assign(analysis, backup.analysis);
    gsBestMenuScan.text ||= backup.text;
    gsBestMenuScan.warnings ||= backup.warnings;
  } else {
    await gsRetakeUnreadableScan(
      gsPhotoWords,
      "Could not calculate a potential match. Retake the photo."
    );
    return;
  }
}

      analysis.note =
        `${analysis.items.length} dishes recognized; ` +
        `${screenable.length} have readable descriptions. ` +
        "This screens visible conflicts only. " +
        "Confirm ingredients and cross-contact with the restaurant.";


// Draw detected warning flags beside menu text.
if (
  gsPhotoWords.length &&
  gsPaintCapturedPhotoFlags(
    gsPhotoWords,
    gsReviewRawMenuCanvas
  )
) {
  capturedMenuPhoto = createMenuPhotoDataURL(
    menuCaptureCanvas,
    1100,
    0.82
  );

  menuResultsPhoto.src = capturedMenuPhoto;
}

      gsMenuAudit.text = gsBestMenuScan.text;
      gsMenuAudit.analysis = gsBestMenuScan.analysis;
      gsMenuAudit.warnings = gsBestMenuScan.warnings;

      lastRecognizedMenuText = gsBestMenuScan.text;
      lastDetectedMenuWarnings =
        gsBestMenuScan.warnings;

      try {
        if (!saveCapturedMenu()) {
          throw new Error("Could not save menu");
        }

        gsReviewRawMenuCanvas = null;


        // Open the saved scan as restaurant-style meals.
        const scan = getSavedMenuScans()[0];

        if (!scan?.menuAnalysis?.items?.length) {
          throw new Error(
            "Saved scan has no recognized dishes"
          );
        }

       

        const score = scan.menuAnalysis.percentage;
        const hasScore = Number.isFinite(score);
        const positive = hasScore && score >= 70;

        resultTitle.textContent = hasScore
          ? `${score}% POTENTIAL MATCH`
          : "MATCH UNAVAILABLE";

        resultSubtitle.textContent = hasScore
          ? "Based on detected menu text. Confirm ingredients with the restaurant."
          : "Dishes recognized, but ingredients need verification. Review the meals.";

        resultIcon.className =
          "ph result-icon " +
          (hasScore
            ? (positive
                ? "ph-check-circle"
                : "ph-x-circle")
            : "ph-info");

        screens.result.classList.toggle(
          "no-match",
          !positive
        );

        resultCard.classList.toggle(
          "bad-match",
          !positive
        );

        showScreen("result");

        const version = ++state.flowVersion;

        
setTimeout(() => {
  if (
    version !== state.flowVersion ||
    state.screen !== "result"
  ) return;

  // Now open the meals after compatibility is shown.
  gsOpenSavedMenuAsRestaurant(scan);

}, 1800);



      } catch (error) {
        console.error("Menu save:", error);

        menuSaveStatus.textContent =
          "Could not save menu. Please try again.";

        saveMenuResultsButton.disabled = false;
      }
    },
    true
  );


  // Prevent uncertain OCR from appearing
  // as fully compatible restaurant meals.
  const gsOpenBeforeStillPhotoV2 =
    gsOpenSavedMenuAsRestaurant;

  
    gsOpenSavedMenuAsRestaurant = function (scan) {
      if (
        !Array.isArray(scan?.menuAnalysis?.items) ||
        scan.menuAnalysis.items.length === 0
      ) {
        openMenuResults(scan?.photo || "", true);
  
        gsShowMenuScore(
          scan?.menuAnalysis ||
          gsScorePhotoDishes([])
        );
  
        return;
      }
  
      // Open recognized meals even when the
      // compatibility percentage is unavailable.
      return gsOpenBeforeStillPhotoV2(scan);
    };

  // ===============================================
  // MOBILE ONBOARDING + MENU SCANNER IMPROVEMENTS
  // ===============================================

  // Prevent iPhone Safari from zooming into profile inputs.
  const gsScanFixStyles = document.createElement("style");
  gsScanFixStyles.id = "gs-mobile-form-and-scan-fixes";

  gsScanFixStyles.textContent = `
    #gsOnboarding input[type="text"],
    #gsOnboarding input[type="search"],
    #gsOnboarding textarea,
    #gsOnboarding select {
      font-size: 16px !important;
    }

    /* Readable status message over the camera. */
    #screen-menu-scanner #menuCameraStatus {
      color: #fff !important;
      background: rgba(35, 16, 29, .94) !important;
      border: 1px solid rgba(255,255,255,.5) !important;
      border-radius: 10px !important;
      padding: 9px 12px !important;
      text-shadow: none !important;
      font-size: 14px !important;
      font-weight: 600 !important;
      line-height: 1.35 !important;
    }

    /* Replace the faint green photo-review message. */
    #screen-menu-results #menuSaveStatus,
    #screen-menu-results .menu-save-status {
      color: #591536 !important;
      background: #fff4f8 !important;
      border: 1px solid #b65c91 !important;
      border-radius: 9px !important;
      padding: 10px 12px !important;
      margin: 12px !important;
      font-size: 14px !important;
      font-weight: 600 !important;
      line-height: 1.45 !important;
      text-align: center !important;
      text-shadow: none !important;
    }
  `;

  document.head.appendChild(gsScanFixStyles);


  // ===============================================
  // SCAN THE FULL MENU IN OVERLAPPING SECTIONS
  // ===============================================

  startLiveMenuOCR = async function () {
    const generation = ++menuOCRGeneration;

    const active = () =>
      generation === menuOCRGeneration &&
      state.screen === "menuScanner" &&
      !!menuCameraStream;

    let worker;

    try {
      menuCameraStatus.textContent =
        "Preparing full-menu scan...";

      worker = await getMenuOCRWorker();

      await worker.setParameters({
        tessedit_pageseg_mode: "11"
      });
    } catch (error) {
      if (active()) {
        menuCameraStatus.textContent =
          "Text recognition unavailable. You can still take a photo.";
      }
      return;
    }

    if (!active()) return;

    const canvas = document.createElement("canvas");

    const ctx = canvas.getContext("2d", {
      willReadFrequently: true
    });

    if (!ctx) return;

    while (active()) {
      try {
        const v = menuCameraVideo;
        const vw = v.videoWidth;
        const vh = v.videoHeight;

        if (vw > 0 && vh > 0) {
          const recognizedWords = [];
          const recognizedText = [];

          // Overlapping sections cover the entire image.
          const slices = [
            [0, 0.57],
            [0.43, 0.57]
          ];

          for (const [
            startFraction,
            heightFraction
          ] of slices) {
            if (!active()) return;

            const sy = Math.round(startFraction * vh);

            const sh = Math.min(
              vh - sy,
              Math.round(heightFraction * vh)
            );

            const targetWidth = Math.min(
              1900,
              vw * 1.8
            );

            const targetHeight = Math.round(
              sh * targetWidth / vw
            );

            canvas.width = Math.max(
              1,
              Math.round(targetWidth)
            );

            canvas.height = Math.max(
              1,
              targetHeight
            );

            ctx.drawImage(
              v,
              0, sy, vw, sh,
              0, 0, canvas.width, canvas.height
            );

            // Improve white text on dark menu backgrounds.
            const pixels = ctx.getImageData(
              0, 0,
              canvas.width,
              canvas.height
            );

            let sum = 0;
            let count = 0;

            for (
              let i = 0;
              i < pixels.data.length;
              i += 640
            ) {
              sum +=
                pixels.data[i] * 0.299 +
                pixels.data[i + 1] * 0.587 +
                pixels.data[i + 2] * 0.114;

              count++;
            }

            if (count && sum / count < 110) {
              for (
                let i = 0;
                i < pixels.data.length;
                i += 4
              ) {
                const gray =
                  0.299 * pixels.data[i] +
                  0.587 * pixels.data[i + 1] +
                  0.114 * pixels.data[i + 2];

                const light = 255 - gray;

                pixels.data[i] = light;
                pixels.data[i + 1] = light;
                pixels.data[i + 2] = light;
              }

              ctx.putImageData(pixels, 0, 0);
            }

            const result = await worker.recognize(
              canvas,
              {},
              { text: true, blocks: true }
            );

            if (!active()) return;

            recognizedText.push(
              String(result.data?.text || "")
            );

            // Convert section coordinates back into
            // their actual positions in the whole menu.
            for (const word of getOCRWords(result.data)) {
              if (
                !word?.bbox ||
                !word?.text?.trim()
              ) continue;

              const scale = vw / canvas.width;

              recognizedWords.push({
                ...word,
                bbox: {
                  x0: word.bbox.x0 * scale,
                  x1: word.bbox.x1 * scale,
                  y0: sy + word.bbox.y0 * scale,
                  y1: sy + word.bbox.y1 * scale
                }
              });
            }
          }

          // Remove duplicate detections in the overlap.
          const words = [];
          const seen = new Set();

          for (const word of recognizedWords) {
            const key =
              word.text.toLowerCase().trim() + ":" +
              Math.round(word.bbox.x0 / 18) + ":" +
              Math.round(word.bbox.y0 / 18);

            if (seen.has(key)) continue;

            seen.add(key);
            words.push(word);
          }

          const text = recognizedText.join("\n").trim();

          if (text) {
            lastRecognizedMenuText = text;

            gsMenuAudit.text = text;

            gsMenuAudit.analysis =
              gsAnalyzeRecognizedMenu(text);

            document.dispatchEvent(
              new CustomEvent("grub-live-menu-text", {
                detail: { text }
              })
            );
          }

          if (words.length) {
            // Reuse existing red flags and selected profiles.
            const flags = renderMenuARFlags(
              { words, text },
              vw,
              vh
            );

            // Count affected dishes rather than ingredient words.
const liveProfiles = gsLiveSelectedProfiles();

const dishCount = liveProfiles.length === 1
  ? new Set(
      gsAnalyzeRecognizedMenu(text).items
        .filter(dish => gsLiveConflicts(
          dish.name + " " + dish.description,
          liveProfiles
        ).length > 0)
        .map(dish => gsLiveKey(dish.name))
    ).size
  : 0;

menuCameraStatus.textContent =
  liveProfiles.length === 1 && dishCount > 0
    ? `${liveProfiles[0].name} can't eat ${dishCount} item${dishCount === 1 ? "" : "s"} on this menu.`
    : flags > 0
      ? `${flags} potential dietary warning${flags === 1 ? "" : "s"} found. Review the flags.`
      : `${words.length} words detected. Scanning for dietary warnings...`;
          } else {
            clearMenuARFlags();

            menuCameraStatus.textContent =
              "Menu text is unclear. Hold steady and improve lighting.";
          }
        }
      } catch (error) {
        console.warn("Full-menu OCR:", error);

        if (active()) {
          menuCameraStatus.textContent =
            "Could not read this frame. Try better lighting.";
        }
      }

      if (active()) {
        await new Promise(
          resolve => setTimeout(resolve, 900)
        );
      }
    }
  };

  // ===============================================
  // ADD A SECOND CHANCE FOR CAPTURED PHOTO OCR
  // ===============================================

  const gsOriginalStillPhotoOCR = gsScanStillPhoto;

  gsScanStillPhoto = async function (source) {
    const original = await gsOriginalStillPhotoOCR(source);

    const existingCount =
      original?.analysis?.count || 0;

    if (
      existingCount >= 2 &&
      original.analysis.items
        ?.filter(item => item.description?.trim())
        .length >= 2
    ) {
      return original;
    }

    if (
      !window.Tesseract ||
      !source?.width ||
      !source?.height
    ) {
      return original;
    }

    const worker = await window.Tesseract.createWorker(
      "eng"
    );

    const canvas = document.createElement("canvas");

    const ctx = canvas.getContext("2d", {
      willReadFrequently: true
    });

    if (!ctx) {
      await worker.terminate();
      return original;
    }

    const allDishes = [];
    const texts = [];
    const extraWords = [];

    try {
      await worker.setParameters({
        tessedit_pageseg_mode: "11"
      });

      for (const [start, height] of [
        [0, 0.58],
        [0.42, 0.58]
      ]) {
        const sy = Math.round(
          source.height * start
        );

        const sh = Math.min(
          source.height - sy,
          Math.round(source.height * height)
        );

        const sw = source.width;

        const width = Math.round(
          Math.min(2000, sw * 1.8)
        );

        canvas.width = Math.max(1, width);

        canvas.height = Math.max(
          1,
          Math.round(sh * width / sw)
        );

        ctx.drawImage(
          source,
          0, sy, sw, sh,
          0, 0, canvas.width, canvas.height
        );

        const result = await worker.recognize(
          canvas,
          {},
          { text: true, blocks: true }
        );

        const text = String(
          result.data?.text || ""
        ).trim();

        texts.push(text);


        for (const w of getOCRWords(result.data)) {
          if (!w?.bbox || !w?.text) continue;

          const scale = sw / canvas.width;

          extraWords.push({
            text: w.text,
            bbox: {
              x0: w.bbox.x0 * scale,
              x1: w.bbox.x1 * scale,
              y0: sy + w.bbox.y0 * scale,
              y1: sy + w.bbox.y1 * scale
            }
          });
        }


        allDishes.push(
          ...gsExtractPhotoDishes(
            gsPhotoLines(result.data)
          )
        );

        // Recover numbered menu headings such as
        // 01 / SEAFOOD LINGUINE.
        // These remain unverified if confidence is low.
        if (!allDishes.length && text) {
          let current = null;

          for (const raw of text.split(/\n/)) {
            const line = raw
              .replace(/\s+/g, " ")
              .trim();

            if (!line) continue;

            const numbered = line.match(
              /^\d{1,2}\s*[\/.\-)]\s*([A-Za-z].{5,64})$/
            );

            const letters = line.match(
              /[A-Za-z]/g
            ) || [];

            const upper = letters.filter(
              character =>
                character === character.toUpperCase()
            ).length;

            const title = numbered?.[1] || line;

            if (
              numbered ||
              (
                letters.length >= 7 &&
                upper / letters.length >= 0.83 &&
                line.length < 66 &&
                /[A-Za-z]{3}/.test(line)
              )
            ) {
              current = {
                name: title,
                description: [],
                titleConfidence: 50,
                y: allDishes.length
              };

              allDishes.push(current);
            } else if (
              current &&
              line.length > 7
            ) {
              current.description.push(line);
            }
          }
        }
      }
    } catch (error) {
      console.warn(
        "Additional photo recognition:",
        error
      );
      return original;
    } finally {
      await worker.terminate();
    }

    const unique = new Map();

    for (const dish of allDishes) {
      const key = String(dish.name)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

      if (!key) continue;

      const old = unique.get(key);

      if (
        !old ||
        (dish.description?.length || 0) >
        (old.description?.length || 0)
      ) {
        unique.set(key, dish);
      }
    }

    const dishes = [...unique.values()];

    if (dishes.length <= existingCount) {
      return original;
    }

    const analysis = gsScorePhotoDishes(dishes);

    // Never treat partially recognized text as safe.
    analysis.percentage = null;

    analysis.note =
      "Some menu items were recovered, but the entire recipe " +
      "was not verified. Do not use this scan to determine allergy safety.";

    
return {
  text: [
    original?.text || "",
    ...texts
  ].filter(Boolean).join("\n"),
  dishes,
  analysis,
  words: extraWords.length
    ? extraWords
    : (original.words || [])
};

  };

  // END FINAL PHOTO OCR V2


  // END MENU SCANNER IMPROVEMENTS

  // ==========================================
  // DISCOVERY + RECENT RESTAURANTS UI UPDATES
  // ==========================================

  // Remove Scan Again because the back button
  // already handles navigation.
  scanAgainButton.hidden = true;

  scanAgainButton.style.setProperty(
    "display",
    "none",
    "important"
  );

  // Replace RECENT RESTAURANTS text with an icon.
  // Keep its original click functionality.
  openRecallButton.innerHTML = `
    <i
      class="ph ph-clock-counter-clockwise"
      aria-hidden="true"
    ></i>
  `;

  openRecallButton.setAttribute(
    "aria-label",
    "Recent restaurants"
  );

  openRecallButton.title = "Recent restaurants";

  // ==========================================
  // MOBILE-FIRST STYLING
  // ==========================================

  const gsPolishStyles = document.createElement("style");

  gsPolishStyles.id = "gs-discovery-recent-polish";

  gsPolishStyles.textContent = `

    
/* MENU: RECENTS BUTTON ALIGNED WITH TITLE */

#screen-menu .menu-page {
  position: relative !important;
}

#screen-menu .restaurant-top-row {
  position: relative !important;
}

#screen-menu #scanAgainButton {
  display: none !important;
}

#screen-menu .restaurant-top-row > #restaurantName {
  box-sizing: border-box !important;
  padding-left: 55px !important;
  padding-right: 55px !important;
}

#screen-menu .restaurant-top-row > #openRecallButton {
  position: absolute !important;
  top: 50% !important;
  right: 16px !important;
  left: auto !important;
  transform: translateY(-50%) !important;

  display: grid !important;
  place-items: center !important;

  width: 46px !important;
  min-width: 46px !important;
  height: 46px !important;
  min-height: 46px !important;

  margin: 0 !important;
  padding: 0 !important;

  border: 2px solid #591536 !important;
  border-radius: 50% !important;

  background: white !important;
  color: #591536 !important;

  box-shadow: 0 5px 12px rgba(0,0,0,.18) !important;

  z-index: 201 !important;
  cursor: pointer !important;
}

#screen-menu .restaurant-top-row > #openRecallButton i {
  font-size: 23px !important;
  line-height: 1 !important;
}


    /* FOOD PROFILES: Circular Edit button */

    #gsManageProfilesButton {
      border-radius: 50% !important;
    }

    /* DISCOVER: Lower title toward back arrow */

    #screen-plans .wireframe-choice-page > h2 {
      margin-top: 20px !important;
    }

    /* DISCOVER: Larger descriptions closer to icons */

    #screen-plans .gs-discovery-description {
      bottom: 27px !important;
      padding: 0 12px 7px !important;

      font-size: clamp(
        16px,
        4.2vw,
        19px
      ) !important;

      line-height: 1.28 !important;
      white-space: normal !important;
      text-align: center !important;
    }

    #screen-plans .gs-discovery-button span {
      text-transform: none !important;
    }

    /* RECENTS: Title, tagline, then filter */

    #screen-recall
    .recall-page
    .gs-recall-heading-row {
      margin-bottom: 0 !important;
      gap: 0 !important;
    }

    #screen-recall .recall-header > p {
      margin: 7px 0 14px !important;
      color: #666 !important;

      font-size: 14px !important;
      line-height: 1.4 !important;
    }

    #screen-recall
    .recall-page
    #gsRecallFilter {
      position: static !important;
      display: block !important;

      align-self: flex-start !important;

      width: auto !important;
      min-height: 44px !important;

      margin: 0 0 16px !important;

      font-size: 14px !important;
    }

    #screen-recall .recall-card[hidden] {
      display: none !important;
    }
  `;

  document.head.appendChild(gsPolishStyles);


  // ==========================================
  // FINAL MOBILE ALIGNMENT CORRECTIONS
  // Styling only. No functionality changes.
  // ==========================================

  const gsAlignmentStyles = document.createElement("style");

  gsAlignmentStyles.textContent = `

    /* 1. RECENTS: Center tagline */

    #screen-recall .recall-header > p {
      width: 100% !important;
      margin: 8px 0 16px !important;
      text-align: center !important;
    }

    /* Keep the existing header layout */

    #screen-recall .recall-header {
      display: flex !important;
      flex-direction: column !important;
      align-items: stretch !important;
    }

    #screen-recall #recallBackButton {
      align-self: flex-start !important;
    }

    /* Return filter to the RIGHT side */

    #screen-recall #gsRecallFilter {
      position: static !important;
      align-self: flex-end !important;
      margin: 0 0 16px auto !important;
      width: auto !important;
    }

    /* 2. CENTER CLOSED PROFILE BUTTON CONTENTS */

    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-profile-bar {
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 13px !important;
      padding: 7px 14px !important;
    }

    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-profile-bar-photos {
      flex: 0 0 auto !important;
      align-items: center !important;
    }

    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-profile-bar > i {
      display: grid !important;
      place-items: center !important;
      flex: 0 0 auto !important;
      margin: 0 !important;
    }

    /* 3. SLIGHTLY SMALLER TOOLTIP TEXT */

    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-rotary-swipe-hint {
      font-size: 11px !important;
      line-height: 1.35 !important;
    }

    /* Center the dismiss X precisely */

    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-rotary-hint-dismiss {
      display: grid !important;
      place-items: center !important;
      width: 26px !important;
      height: 26px !important;
      min-width: 26px !important;
      padding: 0 !important;
      line-height: 1 !important;
    }

    #screen-menu
    #profileDisc.gs-profile-enhanced
    .gs-rotary-hint-dismiss i {
      display: block;
      font-size: 17px;
      line-height: 1;
    }
  `;

  document.head.appendChild(gsAlignmentStyles);

  // Use a centered Phosphor X icon instead of
  // the text character, which can sit off-center.
  gsSwipeHintDismiss.innerHTML =
    '<i class="ph ph-x" aria-hidden="true"></i>';


  // ==========================================
  // UPDATE DISCOVERY SCREEN TEXT
  // ==========================================

  // The discovery cards are generated when the
  // screen opens, so update them after creation.

  const gsDiscoveryPage =
    screens.plans.querySelector(
      ".wireframe-choice-page"
    );

  function gsPolishDiscoveryText() {
    const logo = gsDiscoveryPage.querySelector(
      "#gsDiscoverLogo span"
    );

    const menu = gsDiscoveryPage.querySelector(
      "#gsDiscoverMenu span"
    );

    const menuCaption =
      gsDiscoveryPage.querySelector(
        "#gsDiscoverMenu + .gs-discovery-description"
      );

    if (
      logo &&
      logo.textContent !== "SCAN LOGO"
    ) {
      logo.textContent = "SCAN LOGO";
    }

    if (
      menu &&
      menu.textContent !== "LIVE MENU"
    ) {
      menu.textContent = "LIVE MENU";
    }

    if (
      menuCaption &&
      menuCaption.textContent !==
        "Discover menu items live"
    ) {
      menuCaption.textContent =
        "Discover menu items live";
    }
  }

  new MutationObserver(
    gsPolishDiscoveryText
  ).observe(
    gsDiscoveryPage,
    {
      childList: true,
      subtree: true
    }
  );

  gsPolishDiscoveryText();

  // ==========================================
  // RECENTS: REARRANGE TITLE + FILTER
  // ==========================================

  const gsRecallHeading =
    screens.recall.querySelector(
      ".gs-recall-heading-row"
    );

  const gsRecallSubtitle =
    screens.recall.querySelector(
      ".recall-header > p"
    );

  const gsRecallFilter =
    document.getElementById("gsRecallFilter");

  if (
    gsRecallHeading &&
    gsRecallSubtitle &&
    gsRecallFilter
  ) {
    // Move subtitle directly under title.
    gsRecallHeading.after(gsRecallSubtitle);

    // Move filter underneath subtitle.
    gsRecallSubtitle.after(gsRecallFilter);

    const selectedFilter =
      gsRecallFilter.value || "all";

    // Desired dropdown order.
    gsRecallFilter.innerHTML = `
      <option value="all">All</option>
      <option value="logo">Logo</option>
      <option value="menu">Menu</option>
      <option value="search">Search</option>
    `;

    gsRecallFilter.value = selectedFilter;
  }

  // ==========================================
  // RECENTS: TRACK HOW RESTAURANTS WERE FOUND
  // ==========================================

  // Keep the original recall storage format.
  // Save source information for this session.

  const gsRecallSources = new Map();

  const gsOriginalSaveRestaurant =
    saveRestaurantToRecall;

  saveRestaurantToRecall = function(index) {

    const method =
      state.screen === "analyzer" ||
      state.selectedScanType === "analyzer"
        ? "search"
        : "logo";

    gsRecallSources.set(index, method);

    return gsOriginalSaveRestaurant(index);
  };

  // ==========================================
  // RECENTS: WORKING CATEGORY FILTER
  // ==========================================

  const gsRenderRecallBeforeFilter =
    renderRecallList;

  renderRecallList = function(...args) {

    // Preserve the existing recall cards,
    // colors, scores, and click handlers.
    const result =
      gsRenderRecallBeforeFilter(...args);

    const mode =
      gsRecallFilter?.value || "all";

    // Restaurant cards use the same sorted
    // order as the original recall renderer.
    const orderedIndices =
      getRecallList().sort((a, b) =>
        groupCompatibility(restaurants[b]) -
        groupCompatibility(restaurants[a])
      );

    const restaurantCards =
      recallList.querySelectorAll(
        ".recall-card:not(.menu-photo-recall)"
      );

    restaurantCards.forEach((card, index) => {

      const restaurantIndex =
        orderedIndices[index];

      card.dataset.recallSource =
        gsRecallSources.get(restaurantIndex) ||
        "unknown";

    });

    // Saved menu photographs are Menu entries.
    recallList.querySelectorAll(
      ".menu-photo-recall"
    ).forEach(card => {

      card.dataset.recallSource = "menu";

    });

    let visible = 0;

    recallList.querySelectorAll(
      ".recall-card"
    ).forEach(card => {

      const show =
        mode === "all" ||
        card.dataset.recallSource === mode;

      card.hidden = !show;

      card.style.display =
        show ? "" : "none";

      if (show) visible++;
    });

    recallEmpty.style.display =
      visible ? "none" : "block";

    recallEmpty.textContent =
      mode === "all"
        ? "No recent restaurants or menus yet."
        : `No ${mode} entries yet.`;

    return result;
  };

  gsRecallFilter?.addEventListener(
    "change",
    () => renderRecallList()
  );

  // END DISCOVERY + RECENTS UPDATES


  // FIX: Place Recents filter on the right,
  // directly underneath the centered tagline.

  const gsRightFilter = document.getElementById(
    "gsRecallFilter"
  );

  const gsRightTagline = document.querySelector(
    "#screen-recall .recall-header > p"
  );

  if (gsRightFilter && gsRightTagline) {
    const filterRow = document.createElement("div");
    filterRow.id = "gsRecallFilterRightRow";

    filterRow.style.cssText = `
      display: flex !important;
      justify-content: flex-end !important;
      align-items: center !important;
      width: 100% !important;
      box-sizing: border-box !important;
      padding: 0 12px !important;
      margin: 0 0 16px !important;
    `;

    gsRightTagline.after(filterRow);
    filterRow.appendChild(gsRightFilter);

    gsRightFilter.style.setProperty(
      "position", "static", "important"
    );

    gsRightFilter.style.setProperty(
      "margin", "0", "important"
    );

    gsRightFilter.style.setProperty(
      "align-self", "auto", "important"
    );
  }


  // ==========================================
  // LIVE + CAPTURED MENU WARNING FLAGS
  // ==========================================

  function gsFlagMatches(words) {
    const selected = selectedUsers().filter(person =>
      !person.requiresVerification &&
      (!window.GrubLiveScan ||
        typeof window.GrubLiveScan.includesUser !== "function" ||
        window.GrubLiveScan.includesUser(person.name))
    );

    const matches = [];

    const sameLine = (a, b) =>
      a?.bbox && b?.bbox &&
      Math.abs(a.bbox.y0 - b.bbox.y0) <
        Math.max(16, (a.bbox.y1 - a.bbox.y0) * 0.8) &&
      Math.abs(b.bbox.x0 - a.bbox.x1) <
        Math.max(70, (a.bbox.y1 - a.bbox.y0) * 5);

    for (let i = 0; i < words.length; i++) {
      const word = words[i];

      if (!word?.bbox || !word?.text?.trim()) continue;

      const previous = sameLine(words[i - 1], word)
        ? words[i - 1].text : "";

      const next = sameLine(word, words[i + 1])
        ? words[i + 1].text : "";

      // Avoid flagging explicitly vegan substitutes.
      if (
        /^(vegan|plant.based)$/i.test(previous) &&
        /^(chicken|cheese|fish|beef|pork|mayo)$/i.test(word.text)
      ) continue;

      if (
        /^coconut$/i.test(previous) &&
        /^milk$/i.test(word.text)
      ) continue;

      const current = String(word.text)
        .replace(/[^\p{L}-]/gu, "");

      const compound = `${current} ${next}`;

      const affected = selected.filter(person =>
        (person.filters || []).some(filter => {
          const pattern = gsScreeningPatterns[filter];

          return pattern && (
            pattern.test(current) ||
            (
              pattern.test(compound) &&
              !pattern.test(next) &&
              !/^(vegan|plant.based|coconut)$/i.test(current)
            )
          );
        })
      );

      if (!affected.length || !current) continue;

      const key =
        `${Math.round(word.bbox.x0 / 18)}:` +
        `${Math.round(word.bbox.y0 / 18)}:` +
        current.toLowerCase();

      if (matches.some(item => item.key === key)) continue;

      matches.push({
        word,
        affected,
        key,
        label: current
      });

      if (matches.length >= 12) break;
    }

    return matches;
  }

  const gsPreviousLiveFlagRenderer = renderMenuARFlags;

  renderMenuARFlags = function (
    data,
    imageWidth,
    imageHeight
  ) {
    // Preserve existing compatibility analysis.
    const originalCount = gsPreviousLiveFlagRenderer(
      data,
      imageWidth,
      imageHeight
    );

    const matches = gsFlagMatches(getOCRWords(data));

    if (!matches.length) return originalCount;

    clearMenuARFlags();

    const bounds = getMenuVideoBounds(
      imageWidth,
      imageHeight
    );

    const placed = [];
    const warnings = [];

    for (const item of matches) {
      const badge = document.createElement("div");

      badge.className = "menu-ar-warning";

      badge.style.cssText =
        "position:absolute;display:flex;" +
        "align-items:center;gap:4px;" +
        "padding:4px 6px;" +
        "background:#381226;color:white;" +
        "border:2px solid #ff4962;" +
        "border-radius:999px;" +
        "box-shadow:0 3px 8px #0009;" +
        "z-index:30;box-sizing:border-box;" +
        "white-space:nowrap;visibility:hidden;";

      const flag = document.createElement("span");
      flag.textContent = "🚩";
      flag.style.fontSize = "18px";

      badge.append(flag);

      item.affected.forEach(person => {
        const avatar = document.createElement("img");

        avatar.crossOrigin = "anonymous";
        avatar.src = person.image || gsDefaultAvatar;
        avatar.alt = person.name;

        avatar.style.cssText =
          "width:26px;height:26px;" +
          "border-radius:50%;" +
          "border:2px solid white;" +
          "object-fit:cover;";

        avatar.onerror = () => {
          avatar.src = gsDefaultAvatar;
        };

        badge.append(avatar);
      });

      badge.title =
        `Possible conflict: ${item.label} for ` +
        item.affected.map(p => p.name).join(", ");

      badge.setAttribute("aria-label", badge.title);

      menuARFlagLayer.append(badge);

      const w =
        badge.offsetWidth ||
        38 + 28 * item.affected.length;

      const h = badge.offsetHeight || 34;

      const { bbox } = item.word;

      const right =
        bounds.left + bbox.x1 * bounds.scale;

      const left =
        bounds.left + bbox.x0 * bounds.scale;

      const centerY =
        bounds.top +
        (bbox.y0 + bbox.y1) * bounds.scale / 2;

      const optionsX = [
        right + 6,
        left - w - 6,
        bounds.width - w - 6
      ];

      let placedAt = null;

      for (const xCandidate of optionsX) {
        const x = Math.max(
          4,
          Math.min(
            bounds.width - w - 4,
            xCandidate
          )
        );

        for (const deltaY of [0, -38, 38, -76, 76]) {
          const y = Math.max(
            4,
            Math.min(
              bounds.height - h - 4,
              centerY - h / 2 + deltaY
            )
          );

          if (!placed.some(box =>
            x < box.x + box.w + 5 &&
            x + w + 5 > box.x &&
            y < box.y + box.h + 5 &&
            y + h + 5 > box.y
          )) {
            placedAt = { x, y };
            break;
          }
        }

        if (placedAt) break;
      }

      if (!placedAt) {
        badge.remove();
        continue;
      }

      badge.style.left = `${placedAt.x}px`;
      badge.style.top = `${placedAt.y}px`;
      badge.style.visibility = "visible";

      placed.push({
        ...placedAt,
        w,
        h
      });

      warnings.push({
        word: item.label,
        profiles: item.affected.map(p => p.name)
      });
    }

    gsMenuAudit.warnings = warnings;
    lastDetectedMenuWarnings = warnings;

    return warnings.length || originalCount;
  };

  // Draw red flags directly into the captured photo.
  function gsPaintCapturedPhotoFlags(words, rawCanvas) {
    const matches = gsFlagMatches(words);

    if (!matches.length || !rawCanvas) return false;

    const ctx = menuCaptureCanvas.getContext("2d");

    if (!ctx) return false;

    const width = rawCanvas.width;
    const height = rawCanvas.height;

    menuCaptureCanvas.width = width;
    menuCaptureCanvas.height = height;

    ctx.drawImage(rawCanvas, 0, 0);

    const occupied = [];

    for (const { word, affected } of matches) {
      const label = affected
        .map(p => p.name)
        .join(" · ");

      const fontPx = Math.max(
        22,
        Math.min(38, width * 0.025)
      );

      ctx.font = `bold ${fontPx}px Arial`;

      const w = Math.min(
        width - 16,
        ctx.measureText(label).width + fontPx + 26
      );

      const h = fontPx + 20;

      let x = Math.min(
        width - w - 8,
        word.bbox.x1 + 10
      );

      if (x < word.bbox.x1) {
        x = Math.max(
          8,
          word.bbox.x0 - w - 10
        );
      }

      let y = Math.max(
        8,
        Math.min(
          height - h - 8,
          word.bbox.y0 -
            (h - (word.bbox.y1 - word.bbox.y0)) / 2
        )
      );

      for (
        let i = 0;
        i < 7 && occupied.some(b =>
          x < b.x + b.w + 5 &&
          x + w + 5 > b.x &&
          y < b.y + b.h + 5 &&
          y + h + 5 > b.y
        );
        i++
      ) {
        y = Math.max(
          8,
          Math.min(height - h - 8, y + h + 6)
        );
      }

      // Dark badge with a red border.
      ctx.fillStyle = "#381226";
      ctx.strokeStyle = "#ff4962";
      ctx.lineWidth = 3;

      ctx.beginPath();

      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(x, y, w, h, 16);
      } else {
        ctx.rect(x, y, w, h);
      }

      ctx.fill();
      ctx.stroke();

      // Draw a red flag and white pole.
      ctx.fillStyle = "white";
      ctx.fillRect(x + 10, y + 10, 3, h - 19);

      ctx.fillStyle = "#ff4962";
      ctx.beginPath();
      ctx.moveTo(x + 13, y + 10);
      ctx.lineTo(x + 13 + fontPx * 0.7, y + 10);
      ctx.lineTo(
        x + 13 + fontPx * 0.52,
        y + 10 + fontPx * 0.3
      );
      ctx.lineTo(
        x + 13 + fontPx * 0.7,
        y + 10 + fontPx * 0.6
      );
      ctx.lineTo(x + 13, y + 10 + fontPx * 0.6);
      ctx.fill();

      ctx.fillStyle = "white";
      ctx.fillText(
        label,
        x + fontPx + 12,
        y + h - 12
      );

      occupied.push({ x, y, w, h });
    }

    return true;
  }

// ==========================================
// VIEW SAVED PHOTO FROM MEAL SCREEN
// ==========================================

let gsViewingScannedPhotoFromMeals = false;

const gsRenderMenuBeforePhotoShortcut = renderMenu;

renderMenu = function (...args) {
  const output =
    gsRenderMenuBeforePhotoShortcut(...args);

  const isScannedMeal =
    state.restaurant === gsOpenedScanRestaurantIndex &&
    Boolean(gsOpenedScan?.photo);

  let shortcut = screens.menu.querySelector(
    "#gsViewScannedPhoto"
  );

  if (!isScannedMeal) {
    shortcut?.remove();
    return output;
  }

  if (!shortcut) {
    shortcut = document.createElement("button");

    shortcut.id = "gsViewScannedPhoto";
    shortcut.type = "button";
    shortcut.textContent = "VIEW SCANNED PHOTO";

    shortcut.style.cssText =
      "display:block;width:calc(100% - 36px);" +
      "margin:12px 18px;padding:12px;" +
      "min-height:44px;" +
      "border:2px solid #591536;" +
      "border-radius:22px;" +
      "background:white;color:#591536;" +
      "font-weight:700;" +
      "box-shadow:0 3px 9px #0002;";

    // Place the button above the meals.
    menuGrid.before(shortcut);

    shortcut.addEventListener("click", () => {
      if (!gsOpenedScan?.photo) return;

      gsViewingScannedPhotoFromMeals = true;

      openMenuResults(
        gsOpenedScan.photo,
        true
      );
    });
  }

  return output;
};

// Return from the saved photo to the meals.
menuResultsBack.addEventListener(
  "click",
  event => {
    if (
      !gsViewingScannedPhotoFromMeals ||
      state.screen !== "menuResults"
    ) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    gsViewingScannedPhotoFromMeals = false;

    showScreen("menu");
    renderMenu();
  },
  true
);


  // ==========================================
  // MENU SNAPSHOTS: LIVE FLAGS ONLY
  // ==========================================

  const gsLiveOnlyMenuStyles =
    document.createElement("style");

  gsLiveOnlyMenuStyles.id = "gs-menu-live-only";

  gsLiveOnlyMenuStyles.textContent = `
    #screen-menu-scanner #captureMenuButton,
    #screen-menu-scanner #gs-camera-match-score {
      display: none !important;
    }
  `;

  document.head.appendChild(gsLiveOnlyMenuStyles);

  captureMenuButton.hidden = true;

  // Prevent photo capture and the old saving flow.
  // This applies ONLY to Menu Snapshots.
  screens.menuScanner.addEventListener(
    "click",
    event => {
      if (!event.target.closest("#captureMenuButton")) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true
  );

  // Continue rendering live dietary flags.
  // Remove the old compatibility percentage display.
  const gsLiveOnlyFlagRenderer = renderMenuARFlags;

  renderMenuARFlags = function (...args) {
    const flagCount = gsLiveOnlyFlagRenderer(...args);

    screens.menuScanner
      .querySelector("#gs-camera-match-score")
      ?.remove();

    return flagCount;
  };

  // ==========================================
  // FOOD DISCOVERY MODE FILTER
  // ==========================================

  const gsDiscoverySwitchStyle =
    document.createElement("style");

 
gsDiscoverySwitchStyle.textContent = `
.gs-discovery-mode-switch {
  -webkit-appearance: none !important;
  appearance: none !important;
  position: fixed !important;
  top: calc(88px + env(safe-area-inset-top)) !important;
  right: 16px !important;
  z-index: 1000 !important;
  box-sizing: border-box !important;
  width: min(190px, calc(100vw - 32px)) !important;
  height: 50px !important;
  min-height: 50px !important;
  margin: 0 !important;
  padding: 0 44px 0 16px !important;
  border: 2px solid #591536 !important;
  border-radius: 16px !important;
  background-color: #fff !important;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='10' viewBox='0 0 14 10'%3E%3Cpath d='M2 2l5 5 5-5' fill='none' stroke='%23591536' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") !important;
  background-position: right 16px center !important;
  background-size: 14px 10px !important;
  background-repeat: no-repeat !important;
  color: #591536 !important;
  box-shadow: 0 4px 12px rgba(0,0,0,.22) !important;
  font-size: 14px !important;
  font-weight: 700 !important;
}

#screen-camera .camera-title {
  text-shadow: 0 2px 3px #000,
               0 0 12px #000 !important;
}

#screen-camera .gs-mode-subtitle {
  display: table;
  max-width: calc(100% - 70px);
  margin: 7px auto 0 !important;
  padding: 5px 10px;
  border-radius: 9px;
  background: rgba(0,0,0,.62);
  font-weight: 700 !important;
  text-shadow: 0 1px 4px black !important;
}

#screen-camera .tracking-status {
  left: 50% !important;
  right: auto !important;
  transform: translateX(-50%);
  width: max-content;
  max-width: calc(100% - 28px);
  padding: 7px 13px;
  border-radius: 20px;
  background: rgba(0,0,0,.65);
  font-size: 14px;
  font-weight: 700;
  text-shadow: 0 1px 4px black;
}

#screen-menu-scanner .gs-mode-subtitle {
  font-weight: 700 !important;
  text-shadow: 0 2px 6px rgba(0,0,0,.95) !important;
}
`;


  document.head.appendChild(gsDiscoverySwitchStyle);

  let gsDiscoverySwitchRequest = 0;

  const gsDiscoveryScreens = [
    { screen: "camera", mode: "logo" },
    { screen: "menuScanner", mode: "menu" },
    { screen: "analyzer", mode: "search" }
  ];

  gsDiscoveryScreens.forEach(({ screen, mode }) => {
    const picker = document.createElement("select");

    picker.className = "gs-discovery-mode-switch";

    picker.setAttribute(
      "aria-label",
      "Switch food discovery mode"
    );

    picker.innerHTML = `
      <option value="logo">Scan Logo</option>
      <option value="menu">Live Menu</option>
      <option value="search">Search Area</option>
    `;

    picker.value = mode;
    screens[screen].appendChild(picker);

 
    const handleModeSelection = () => {
      const nextMode = picker.value;
      const destination = {
        logo: "camera",
        menu: "menuScanner",
        search: "analyzer"
      }[nextMode];

      // Keep each dropdown matched to its own screen.
      if (!destination || nextMode === mode || state.screen !== screen) {
        picker.value = mode;
        return;
      }

      const request = ++gsDiscoverySwitchRequest;
      const leavingLogo = state.screen === "camera";

      state.flowVersion++;
      state.scanComplete = false;
      state.selectedScanType =
        nextMode === "search" ? "analyzer" : nextMode;

      // Show the correct screen immediately.
      picker.value = mode;
      showScreen(destination);

      // Keep the new screen's dropdown synchronized.
      const destinationPicker = screens[destination].querySelector(
        ".gs-discovery-mode-switch"
      );

      if (destinationPicker) {
        destinationPicker.value = nextMode;
      }

      (async () => {
        if (leavingLogo) await stopAR();

        if (
          request !== gsDiscoverySwitchRequest ||
          state.screen !== destination
        ) return;

        if (nextMode === "logo") await startAR();
        if (nextMode === "menu") await startMenuCamera();
        if (nextMode === "search") renderAnalyzerRecommendations();
      })().catch(error => {
        console.error("Discovery mode switch failed:", error);
      });
    };

    picker.addEventListener("input", handleModeSelection);
    picker.addEventListener("change", handleModeSelection);

  });


  // ==========================================
  // CAMERA TITLES: SHORT GUIDANCE
  // ==========================================

  const gsCameraSubtitleStyle =
    document.createElement("style");


 

    gsCameraSubtitleStyle.textContent = `
    /* SHARED CAMERA HEADER DESIGN */
    #screen-camera .camera-header,
    #screen-menu-scanner .menu-scanner-header {
      box-sizing: border-box !important;
      width: 100% !important;
      max-width: none !important;
      background: #f5f5f5 !important;
      color: #111 !important;
      text-align: center !important;
      overflow: visible !important;
      z-index: 10 !important;
    }
  
    /* LOGO SCANNER: OVERLAY EXISTING CAMERA */
    #screen-camera .camera-header {
      position: absolute !important;
      top: calc(85px + env(safe-area-inset-top)) !important;
      left: 0 !important;
      right: 0 !important;
      margin: 0 !important;
      padding: 30px 14px 27px !important;
    }
  
    /* MENU SNAPSHOTS: KEEP ORIGINAL FLEX LAYOUT */
    #screen-menu-scanner .menu-scanner-header {
      position: relative !important;
      flex: 0 0 auto !important;
      flex-direction: column !important;
      align-items: center !important;
      gap: 6px !important;
      margin: calc(85px + env(safe-area-inset-top)) 0 0 !important;
      padding: 30px 14px 27px !important;
    }
  
    /* REUSE YOUR EXISTING CHECKERBOARD PATTERN */
    #screen-camera .camera-header::before,
    #screen-camera .camera-header::after,
    #screen-menu-scanner .menu-scanner-header::before,
    #screen-menu-scanner .menu-scanner-header::after {
      content: "" !important;
      position: absolute !important;
      left: 0 !important;
      right: 0 !important;
      width: 100% !important;
      height: 14px !important;
      background-image: var(--gs-home-checker) !important;
      background-size: 80px 80px !important;
      background-position: left top !important;
      background-repeat: repeat !important;
      pointer-events: none !important;
    }
  
    #screen-camera .camera-header::before,
    #screen-menu-scanner .menu-scanner-header::before {
      top: 0 !important;
    }
  
    #screen-camera .camera-header::after,
    #screen-menu-scanner .menu-scanner-header::after {
      bottom: 0 !important;
    }
  
    /* BLACK TITLES INSIDE WHITE HEADER */
    #screen-camera .camera-title,
    #screen-menu-scanner .menu-scanner-header h2 {
      display: block !important;
      width: 100% !important;
      margin: 0 !important;
      padding: 0 8px !important;
      background: transparent !important;
      color: #111 !important;
      font-size: 19px !important;
      line-height: 1.25 !important;
      text-align: center !important;
      text-shadow: none !important;
    }
  
    /* SUBTITLES */
    #screen-camera .gs-mode-subtitle,
    #screen-menu-scanner .gs-mode-subtitle {
      display: block !important;
      width: 100% !important;
      max-width: 340px !important;
      margin: 7px auto 0 !important;
      padding: 0 !important;
      border-radius: 0 !important;
      background: transparent !important;
      color: #222 !important;
      font: 500 13px/1.4 Arial, sans-serif !important;
      text-align: center !important;
      text-shadow: none !important;
    }
  
    /* TOP-RIGHT DISCOVERY FILTER */
    #screen-camera .gs-discovery-mode-switch,
    #screen-menu-scanner .gs-discovery-mode-switch {
      top: calc(12px + env(safe-area-inset-top)) !important;
      right: 14px !important;
      width: min(180px, calc(100vw - 90px)) !important;
      height: 46px !important;
      min-height: 46px !important;
      padding: 0 42px 0 14px !important;
      background-position: right 14px center !important;
    }
  
    /* BACK ARROWS REMAIN AT TOP LEFT */
    #screen-camera #logoScannerBack,
    #screen-menu-scanner #menuScannerBack.gs-existing-back {
      position: fixed !important;
      top: calc(12px + env(safe-area-inset-top)) !important;
      left: 12px !important;
      transform: none !important;
      color: #fff !important;
      z-index: 1001 !important;
    }

/* ==========================================
GRUB SCRUB: CAMERA HEADER REFINEMENTS
========================================== */

/* 1. BLACK TOP AREA ON LOGO SCANNER */
#screen-camera.active::before {
content: "" !important;
position: absolute !important;
top: 0 !important;
left: 0 !important;
right: 0 !important;
height: calc(85px + env(safe-area-inset-top)) !important;
background: #000 !important;
z-index: 4 !important;
pointer-events: none !important;
}

/* 2. MORE SPACE INSIDE WHITE HEADER */
#screen-camera .camera-header,
#screen-menu-scanner .menu-scanner-header {
padding: 42px 16px 38px !important;
}

/* 3. MATCH THE SECOND STRIP TO THE LOWER CAMERA STRIP */

/* Keep the first/top pattern bar unchanged */
#screen-camera .camera-header::before,
#screen-menu-scanner .menu-scanner-header::before {
  height: 24px !important;
}

/* Make the second/bottom pattern bar thinner */
#screen-camera .camera-header::after,
#screen-menu-scanner .menu-scanner-header::after {
  height: 16px !important;
}
/* 4. LARGER TITLES */
#screen-camera .camera-title,
#screen-menu-scanner .menu-scanner-header h2 {
font-size: clamp(21px, 5.8vw, 24px) !important;
line-height: 1.3 !important;
padding: 0 6px !important;
}

/* 5. WIDER AND LARGER TAGLINES */
#screen-camera .gs-mode-subtitle,
#screen-menu-scanner .gs-mode-subtitle {
display: block !important;
width: 100% !important;
max-width: 520px !important;
margin: 10px auto 0 !important;
padding: 0 4px !important;
font: 500 15px/1.45 Arial, sans-serif !important;
text-align: center !important;
}

/* 6. KEEP TOP CONTROLS ABOVE BLACK BACKGROUND */
#screen-camera .gs-discovery-mode-switch,
#screen-menu-scanner .gs-discovery-mode-switch {
z-index: 1000 !important;
}

#screen-camera #logoScannerBack,
#screen-menu-scanner #menuScannerBack.gs-existing-back {
z-index: 1001 !important;
}

  `;
  


  document.head.appendChild(gsCameraSubtitleStyle);


  // ==========================================
  // SEARCH AREA: MATCH BOTH CAMERA HEADERS
  // ==========================================

  const gsSearchHeaderStyle = document.createElement("style");

  gsSearchHeaderStyle.textContent = `
    /* BLACK TOP BAR AND WHITE TITLE AREA */
    #screen-analyzer .analyzer-header {
      position: relative !important;
      box-sizing: border-box !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: flex-start !important;
      width: 100% !important;
      min-height: 0 !important;
      margin: 0 !important;
      padding: calc(130px + env(safe-area-inset-top))
        16px 42px !important;
      gap: 8px !important;
      

      background-color: #f5f5f5 !important;
      background-image: linear-gradient(#b32149, #b32149) !important;
      background-size: 100% calc(88px + env(safe-area-inset-top)) !important;
      background-position: top left !important;
      background-repeat: no-repeat !important;
      

      text-align: center !important;
    }

    /* MATCHING CHECKERBOARD AT TOP AND BOTTOM */
    #screen-analyzer .analyzer-header::before,
    #screen-analyzer .analyzer-header::after {
      content: "" !important;
      position: absolute !important;
      left: 0 !important;
      right: 0 !important;
      height: 24px !important;

      background-color: #b32149 !important;
      background-image: var(--gs-home-checker) !important;
      background-position: left top !important;
      background-size: 80px 80px !important;
      background-repeat: repeat !important;

      pointer-events: none !important;
    }

    /* TOP PATTERN */
    #screen-analyzer .analyzer-header::before {
      top: calc(88px + env(safe-area-inset-top)) !important;
    }

   /* BOTTOM PATTERN: MATCH CAMERA SCREENS */
#screen-analyzer .analyzer-header::after {
  bottom: 0 !important;
  height: 16px !important;
}

    /* TITLE */
    #screen-analyzer .analyzer-header h1 {
      width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      color: #111 !important;
      font-size: clamp(21px, 5.8vw, 24px) !important;
      line-height: 1.3 !important;
      text-align: center !important;
    }

    /* TAGLINE */
    #screen-analyzer .analyzer-header > p {
      width: 100% !important;
      max-width: 520px !important;
      margin: 0 auto !important;
      padding: 0 !important;
      color: #222 !important;
      font: 500 15px/1.45 Arial, sans-serif !important;
      text-align: center !important;
    }

    /* BACK ARROW: TOP LEFT */
    #screen-analyzer #analyzerBack {
      position: fixed !important;
      top: calc(12px + env(safe-area-inset-top)) !important;
      left: 12px !important;
      color: #fff !important;
      z-index: 1001 !important;
    }

    /* SEARCH AREA DROPDOWN: TOP RIGHT */
    #screen-analyzer .gs-discovery-mode-switch {
      top: calc(12px + env(safe-area-inset-top)) !important;
      right: 14px !important;
      width: min(180px, calc(100vw - 90px)) !important;
      height: 46px !important;
      min-height: 46px !important;
      padding: 0 42px 0 14px !important;
      background-position: right 14px center !important;
      z-index: 1000 !important;
    }

    /* LOCATION PIN ABOVE SEARCH FIELD */
    #screen-analyzer .gs-analyzer-pin-row {
      display: flex !important;
      justify-content: flex-end !important;
      align-items: center !important;
      min-height: 44px !important;
      margin: 12px 0 8px !important;
    }

    #screen-analyzer .analyzer-location {
      margin-top: 0 !important;
    }
  `;

  document.head.appendChild(gsSearchHeaderStyle);

  // Keep the existing location button and functionality.
  const gsSearchLocation = screens.analyzer.querySelector(
    ".analyzer-location"
  );

  if (gsSearchLocation && gsUseMyLocation) {
    const gsPinRow = document.createElement("div");
    gsPinRow.className = "gs-analyzer-pin-row";

    gsSearchLocation.before(gsPinRow);
    gsPinRow.appendChild(gsUseMyLocation);

    Object.entries({
      position: "relative",
      top: "auto",
      right: "auto",
      bottom: "auto",
      left: "auto",
      margin: "0"
    }).forEach(([property, value]) => {
      gsUseMyLocation.style.setProperty(
        property, value, "important"
      );
    });
  }


  // ==========================================
  // GRUB SCRUB: CONSISTENT MOBILE DESIGN
  // ==========================================

  const gsUnifiedHeaderStyle = document.createElement("style");

  gsUnifiedHeaderStyle.textContent = `
    /* SAME CHEESEBURGER FONT ON ALL THREE TITLES */
    #screen-camera .camera-title,
    #screen-menu-scanner .menu-scanner-header h2,
    #screen-analyzer .analyzer-header h1 {
      font-family: "Cheeseburger", Arial, sans-serif !important;
      font-weight: 400 !important;
      font-size: clamp(21px, 5.6vw, 24px) !important;
      line-height: 1.25 !important;
      letter-spacing: 0.2px !important;
      text-align: center !important;
    }

    /* KEEP TAGLINE FONTS, ALIGN SPACING */
    #screen-analyzer .analyzer-header > p {
      margin-top: 10px !important;
    }

    /* CONSISTENT WHITE HEADER PANEL SPACING */
    #screen-camera .camera-header,
    #screen-menu-scanner .menu-scanner-header {
      padding-bottom: 38px !important;
    }

    #screen-analyzer .analyzer-header {
      padding-bottom: 38px !important;
    }

    /* SEARCH FIELD AND PIN: SAME ROW */
    #screen-analyzer .analyzer-location {
      display: flex !important;
      align-items: center !important;
      gap: 9px !important;
      margin: 14px 0 26px !important;
    }

    /* SEARCH BAR TAKES AVAILABLE WIDTH */
    #screen-analyzer #analyzerSearchForm.analyzer-search-container {
      flex: 1 1 0% !important;
      width: auto !important;
      min-width: 0 !important;
      margin: 0 !important;
    }

    /* LOCATION PIN TO THE RIGHT OF SEARCH BAR */
    #screen-analyzer #gsUseMyLocation {
      flex: 0 0 44px !important;
      width: 44px !important;
      min-width: 44px !important;
      height: 44px !important;
      min-height: 44px !important;
      margin: 0 !important;
      padding: 0 !important;
      align-self: center !important;
    }

    /* EXTRA SMALL PHONES */
    @media (max-width: 360px) {
      #screen-analyzer .analyzer-location {
        gap: 7px !important;
      }

      #screen-analyzer #gsUseMyLocation {
        flex-basis: 40px !important;
        width: 40px !important;
        min-width: 40px !important;
        height: 40px !important;
        min-height: 40px !important;
      }
    }
  `;

  document.head.appendChild(gsUnifiedHeaderStyle);

  // Move the EXISTING pin, keeping its click functionality.
  const gsSearchFieldRow = screens.analyzer.querySelector(
    ".analyzer-location"
  );

  if (gsSearchFieldRow && gsUseMyLocation) {
    gsSearchFieldRow.appendChild(gsUseMyLocation);

    // Remove the previous, now-empty pin row.
    const oldPinRow = screens.analyzer.querySelector(
      ".gs-analyzer-pin-row"
    );

    if (oldPinRow && !oldPinRow.children.length) {
      oldPinRow.remove();
    }

    gsUseMyLocation.style.setProperty(
      "position", "static", "important"
    );
    gsUseMyLocation.style.setProperty(
      "top", "auto", "important"
    );
    gsUseMyLocation.style.setProperty(
      "right", "auto", "important"
    );
    gsUseMyLocation.style.setProperty(
      "left", "auto", "important"
    );
    gsUseMyLocation.style.setProperty(
      "bottom", "auto", "important"
    );
  }

  const gsLogoHeading =
    screens.camera.querySelector(".camera-title");

  if (
    gsLogoHeading &&
    !screens.camera.querySelector(".gs-mode-subtitle")
  ) {
    const subtitle = document.createElement("p");
    subtitle.className = "gs-mode-subtitle";
    subtitle.textContent =
      "Scan a restaurant's logo to explore more meals";

    gsLogoHeading.after(subtitle);
  }

 
  const gsMenuHeading =
    screens.menuScanner.querySelector(
      ".menu-scanner-header h2"
    );

  if (gsMenuHeading) {
    let subtitle = screens.menuScanner.querySelector(
      ".menu-scanner-header .gs-mode-subtitle"
    );

    if (!subtitle) {
      subtitle = document.createElement("p");
      subtitle.className = "gs-mode-subtitle";
      gsMenuHeading.after(subtitle);
    }

    subtitle.textContent =
    "All profiles = Meals to avoid  |  One profile = Ingredients to avoid";
  
  subtitle.style.setProperty("white-space", "nowrap", "important");
  subtitle.style.setProperty("font-size", "clamp(9px, 2.6vw, 12px)", "important");  }


  // ===============================================
  // GRUB SCRUB: MOBILE FINISHING TOUCHES
  // ===============================================

  const gsFinishStyle = document.createElement("style");
  gsFinishStyle.id = "gs-mobile-finishing-touches";

  gsFinishStyle.textContent = `
    /* 1. PULL HANDLE ON INGREDIENT CARD */
    #screen-dish .ingredients-panel {
      position: relative;
    }

    #screen-dish .gs-ingredients-pull {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      min-height: 44px;
      margin: -10px 0 6px;
      padding: 8px;
      border: 0;
      background: transparent;
      cursor: pointer;
      touch-action: pan-y;
    }

    #screen-dish .gs-ingredients-pull::before {
      content: "";
      display: block;
      width: 56px;
      height: 6px;
      border-radius: 999px;
      background: #591536;
      box-shadow: 0 1px 4px #0002;
    }



    /* LIVE MENU: REMOVE CAMERA BORDERS ONLY */
    #screen-menu-scanner .menu-camera-frame,
    #screen-menu-scanner .menu-camera-container,
    #screen-menu-scanner .menu-camera-guide,
    #screen-menu-scanner #menuCameraVideo {
      border: none !important;
      outline: none !important;
      box-shadow: none !important;
    }
    

/* 3D MEAL: FUNCTIONAL INGREDIENT BOTTOM SHEET */
#screen-dish {
  position: relative !important;
  overflow: hidden !important;
}

#screen-dish .ingredients-panel {
  --gs-sheet-peek: clamp(145px, 22dvh, 190px);

  position: absolute !important;
  left: 0 !important;
  right: 0 !important;
  top: auto !important;
  bottom: 0 !important;

  width: 100% !important;
  
/* Fit the ingredient content instead of filling the screen. */
height: max-content !important;
min-height: 0 !important;
max-height: calc(100dvh - 112px) !important;

  margin: 0 !important;

  border-radius: 22px 22px 0 0 !important;
  padding-bottom: max(
    24px, env(safe-area-inset-bottom)
  ) !important;

  overflow-x: hidden !important;
  overflow-y: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;

  z-index: 30 !important;

  transform: translate3d(
    0,
    calc(100% - var(--gs-sheet-peek)),
    0
  ) !important;

  transition: transform 260ms ease-out !important;
  will-change: transform;
}

#screen-dish .ingredients-panel.gs-sheet-open {
  transform: translate3d(0, 0, 0) !important;
}

#screen-dish .ingredients-panel:not(.gs-sheet-open) {
  overflow-y: hidden !important;
  touch-action: none !important;
}

#screen-dish .gs-ingredients-pull {
  position: sticky !important;
  top: 0 !important;
  z-index: 2 !important;
  touch-action: none !important;
  user-select: none !important;
  -webkit-user-select: none !important;
}


    /* 3. POSITIVE MATCH GREEN */
    #screen-result:not(.no-match) {
      background: #d2dc65 !important;
    }

    /* 4. HIDE RECENT RESTAURANTS FILTER */
    #screen-recall #gsRecallFilter,
    #screen-recall #gsRecallFilterRightRow {
      display: none !important;
    }

    /* 5. DARK PINK CAMERA TOP BARS */
    #screen-camera.active::before {
      background: #b32149 !important;
    }

    #screen-menu-scanner .menu-scanner-page {
      background: linear-gradient(
        to bottom,
        #b32149 0,
        #b32149 calc(85px + env(safe-area-inset-top)),
        #000 calc(85px + env(safe-area-inset-top)),
        #000 100%
      ) !important;
    }

    /* 6. REMOVE OLD LIVE MENU FILTER INTERFACE */
    #screen-menu-scanner #gsLiveScanControls .gs-live-top,
    #screen-menu-scanner #gsLiveFilterPanel {
      display: none !important;
    }

    /* LIVE MENU CIRCULAR PROFILE SELECTOR */
    #gsLiveProfileDisc {
      position: fixed;
      right: max(10px, env(safe-area-inset-right));
      bottom: max(20px, env(safe-area-inset-bottom));
      width: min(220px, calc(100vw - 20px));
      height: 64px;
      z-index: 1200;
      pointer-events: none;
      font-family: Arial, sans-serif;
    }

    #gsLiveProfileDisc button {
      -webkit-tap-highlight-color: transparent;
    }

    #gsLiveProfileDisc .gs-live-disc-toggle {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 9px;
      width: 100%;
      height: 64px;
      padding: 7px 12px;
      border: 2px solid #591536;
      border-radius: 999px;
      color: #591536;
      background: white;
      box-shadow: 0 5px 15px #0003;
      pointer-events: auto;
    }

    #gsLiveProfileDisc .gs-live-disc-preview {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    #gsLiveProfileDisc .gs-live-disc-preview img {
      width: 37px;
      height: 37px;
      object-fit: cover;
      border: 2px solid #b65c91;
      border-radius: 50%;
    }

    #gsLiveProfileDisc .gs-live-disc-arc,
    #gsLiveProfileDisc .gs-live-disc-avatars,
    #gsLiveProfileDisc .gs-live-disc-add {
      display: none;
    }

    #gsLiveProfileDisc.open {
      width: 200px;
      height: 180px;
    }

    #gsLiveProfileDisc.open .gs-live-disc-toggle {
      display: none;
    }

    #gsLiveProfileDisc.open .gs-live-disc-arc {
      display: block;
      position: absolute;
      inset: 0;
      width: 200px;
      height: 180px;
      overflow: visible;
      pointer-events: none;
    }

    #gsLiveProfileDisc .gs-live-disc-arc path {
      fill: none;
      stroke: #591536;
      stroke-width: 9;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    #gsLiveProfileDisc.open .gs-live-disc-avatars {
      display: block;
      position: absolute;
      inset: 0;
      pointer-events: none;
    }

    #gsLiveProfileDisc .gs-live-disc-avatar {
      position: absolute;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 65px;
      height: 65px;
      padding: 4px;
      border: 7px solid #591536;
      border-radius: 50%;
      background: #591536;
      box-shadow: 0 3px 8px #0003;
      pointer-events: auto;
      touch-action: manipulation;
    }

    #gsLiveProfileDisc .gs-live-disc-avatar[aria-pressed="true"] {
      border-color: #b65c91;
      background: #b65c91;
    }

    #gsLiveProfileDisc .gs-live-disc-avatar img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 50%;
      border: 3px solid #a3a63e;
    }

    #gsLiveProfileDisc .gs-live-disc-avatar .gs-live-disc-check {
      position: absolute;
      right: -4px;
      bottom: -3px;
      width: 23px;
      height: 23px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font-size: 14px;
      background: #a3a63e;
      color: white;
    }

    #gsLiveProfileDisc .gs-live-disc-avatar[aria-pressed="false"]
    .gs-live-disc-check {
      background: #591536;
    }

    #gsLiveProfileDisc.open .gs-live-disc-add {
      display: grid;
      place-items: center;
      position: absolute;
      right: 0;
      bottom: 0;
      width: 65px;
      height: 65px;
      border: 0;
      border-radius: 50%;
      background: #a3a63e;
      color: white;
      font-size: 32px;
      pointer-events: auto;
    }

    @media (max-width: 360px) {
      #gsLiveProfileDisc:not(.open) {
        max-width: 190px;
      }

      #gsLiveProfileDisc .gs-live-disc-preview img {
        width: 32px;
        height: 32px;
      }
    }
  `;

  document.head.appendChild(gsFinishStyle);

 
  // -----------------------------------------------
  // 3D INGREDIENT CARD: ACTUAL SWIPE-UP BOTTOM SHEET
  // -----------------------------------------------

  const gsIngredientCard =
    screens.dish.querySelector(".ingredients-panel");

  if (gsIngredientCard) {
    const pull = document.createElement("button");
    pull.type = "button";
    pull.className = "gs-ingredients-pull";
    pull.setAttribute("aria-label", "Expand ingredients");
    pull.setAttribute("aria-expanded", "false");
    gsIngredientCard.prepend(pull);

    const isOpen = () =>
      gsIngredientCard.classList.contains("gs-sheet-open");

    function setSheetOpen(open) {
      gsIngredientCard.classList.toggle("gs-sheet-open", open);
      pull.setAttribute("aria-expanded", String(open));
      pull.setAttribute(
        "aria-label",
        open ? "Collapse ingredients" : "Expand ingredients"
      );

      if (!open) gsIngredientCard.scrollTop = 0;
    }

    function maxSheetOffset() {
      const screenHeight = screens.dish.clientHeight;
      const peek = Math.min(
        190,
        Math.max(145, screenHeight * 0.22)
      );

      return Math.max(
        0,
        gsIngredientCard.offsetHeight - peek
      );
    }

    let drag = null;

    gsIngredientCard.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button > 0) return;

      const onHandle = !!event.target.closest(
        ".gs-ingredients-pull"
      );

      // Allow natural scrolling when expanded.
      if (!onHandle && isOpen()) return;

      // Preserve existing ingredient button clicks.
      if (
        !onHandle &&
        event.target.closest(
          "button, a, input, select, textarea"
        )
      ) return;

      drag = {
        id: event.pointerId,
        y: event.clientY,
        startOffset: isOpen() ? 0 : maxSheetOffset(),
        wasOpen: isOpen(),
        onHandle,
        moved: false
      };

      gsIngredientCard.setPointerCapture?.(
        event.pointerId
      );
    });

    gsIngredientCard.addEventListener("pointermove", event => {
      if (!drag || event.pointerId !== drag.id) return;

      const dy = event.clientY - drag.y;

      if (Math.abs(dy) < 5 && !drag.moved) return;

      drag.moved = true;

      const y = Math.min(
        maxSheetOffset(),
        Math.max(0, drag.startOffset + dy)
      );

      gsIngredientCard.style.setProperty(
        "transition",
        "none",
        "important"
      );

      gsIngredientCard.style.setProperty(
        "transform",
        `translate3d(0, ${y}px, 0)`,
        "important"
      );
    });

    function finishSheetDrag(event, cancelled = false) {
      if (!drag || event.pointerId !== drag.id) return;

      const last = drag;
      drag = null;

      const dy = event.clientY - last.y;

      gsIngredientCard.style.removeProperty("transition");
      gsIngredientCard.style.removeProperty("transform");

      if (cancelled) return;

      if (last.moved && Math.abs(dy) > 35) {
        setSheetOpen(dy < 0);
      } else if (last.onHandle && Math.abs(dy) < 10) {
        setSheetOpen(!last.wasOpen);
      } else {
        setSheetOpen(last.wasOpen);
      }
    }

    gsIngredientCard.addEventListener(
      "pointerup",
      finishSheetDrag
    );

    gsIngredientCard.addEventListener(
      "pointercancel",
      event => finishSheetDrag(event, true)
    );

    // Keyboard and accessibility support.
    pull.addEventListener("click", event => {
      if (event.detail === 0) {
        setSheetOpen(!isOpen());
      }
    });

    // Reset to collapsed when opening another meal.
    new MutationObserver(() => {
      if (screens.dish.classList.contains("active")) {
        setSheetOpen(false);
      }
    }).observe(screens.dish, {
      attributes: true,
      attributeFilter: ["class"]
    });

    setSheetOpen(false);
  }

  // -----------------------------------------------
  // CLICK SOUNDS FOR CAMERA DISCOVERY DROPDOWNS
  // Existing profile popping sounds are unchanged.
  // -----------------------------------------------

  document.addEventListener("pointerdown", event => {
    if (event.target.closest?.(".gs-discovery-mode-switch")) {
      unlockAudio();
      playSound("click");
    }
  }, true);

  document.addEventListener("keydown", event => {
    if (
      (event.key === "Enter" || event.key === " ") &&
      event.target.matches?.(".gs-discovery-mode-switch")
    ) {
      unlockAudio();
      playSound("click");
    }
  }, true);

  // -----------------------------------------------
  // RECENTS: ALWAYS SHOW ALL RESTAURANTS
  // -----------------------------------------------

  const gsHiddenRecallFilter =
    document.getElementById("gsRecallFilter");

  if (gsHiddenRecallFilter) {
    gsHiddenRecallFilter.value = "all";

    gsHiddenRecallFilter.dispatchEvent(
      new Event("change", { bubbles: true })
    );
  }

  // -----------------------------------------------
  // LIVE MENU: REUSE EXISTING DIETARY FILTER STATE
  // -----------------------------------------------

  const gsLegacyLivePanel =
    document.getElementById("gsLiveFilterPanel");

  if (gsLegacyLivePanel) {
    gsLegacyLivePanel.hidden = true;
    gsLegacyLivePanel.style.setProperty(
      "display", "none", "important"
    );
  }

  const gsLiveWheel = document.createElement("nav");
  gsLiveWheel.id = "gsLiveProfileDisc";
  gsLiveWheel.setAttribute(
    "aria-label",
    "Food profiles for live menu flags"
  );

  gsLiveWheel.innerHTML = `
    <svg
      class="gs-live-disc-arc"
      viewBox="0 0 200 180"
      aria-hidden="true"
    >
      <path d="M 34 160 C 7 89, 40 26, 114 22 C 141 22, 164 31, 185 44"></path>
    </svg>

    <div class="gs-live-disc-avatars"></div>

    <button
      type="button"
      class="user-add-button gs-live-disc-toggle"
      aria-label="Choose food profiles for live menu warnings"
      aria-expanded="false"
    >
      <span class="gs-live-disc-preview"></span>
      <i class="ph ph-caret-up" aria-hidden="true"></i>
    </button>

    <button
      type="button"
      class="user-add-button gs-live-disc-add"
      aria-label="Manage food profiles"
      title="Manage food profiles"
    >
      <i class="ph ph-plus" aria-hidden="true"></i>
    </button>
  `;

  screens.menuScanner.appendChild(gsLiveWheel);

  const gsLiveToggle =
    gsLiveWheel.querySelector(".gs-live-disc-toggle");

  const gsLiveAvatars =
    gsLiveWheel.querySelector(".gs-live-disc-avatars");

  const gsLivePreview =
    gsLiveWheel.querySelector(".gs-live-disc-preview");

  let gsLiveOffset = 0;
  let gsLiveSwipeStart = null;
  let gsLiveIgnoreClickUntil = 0;

  function gsLiveWheelRender() {
    const people = selectedUsers();

    const isIncluded = user =>
      !window.GrubLiveScan ||
      window.GrubLiveScan.includesUser(user.name);

    gsLivePreview.replaceChildren();

    const included = people.filter(isIncluded);

    if (!included.length) {
      const text = document.createElement("span");
      text.textContent = "Select profiles";
      text.style.fontSize = "12px";
      text.style.fontWeight = "700";
      gsLivePreview.appendChild(text);
    }

    included.slice(0, 4).forEach(user => {
      const img = document.createElement("img");
      img.src = user.image || gsDefaultAvatar;
      img.alt = "";

      img.onerror = () => {
        img.onerror = null;
        img.src = gsDefaultAvatar;
      };

      gsLivePreview.appendChild(img);
    });

    gsLiveAvatars.replaceChildren();

    if (!people.length) return;

    const slots = [
      { left: "21px", top: "7px" },
      { right: "2px", top: "8px" },
      { left: "3px", bottom: "3px" }
    ];

    for (let i = 0; i < Math.min(3, people.length); i++) {
      const user =
        people[(gsLiveOffset + i) % people.length];

      const selected = isIncluded(user);

      const button = document.createElement("button");
      button.type = "button";
      button.className =
        "user-add-button gs-live-disc-avatar";

      button.setAttribute("aria-pressed", String(selected));
      button.setAttribute(
        "aria-label",
        `${user.name}: ${selected ? "showing" : "not showing"} warnings`
      );

      Object.assign(button.style, slots[i]);

      const img = document.createElement("img");
      img.src = user.image || gsDefaultAvatar;
      img.alt = "";

      img.onerror = () => {
        img.onerror = null;
        img.src = gsDefaultAvatar;
      };

      const tick = document.createElement("span");
      tick.className = "gs-live-disc-check";
      tick.textContent = selected ? "✓" : "+";

      button.append(img, tick);

      button.addEventListener("click", () => {
        if (Date.now() < gsLiveIgnoreClickUntil) return;

        const row = [
          ...document.querySelectorAll(
            "#gsLivePeople .gs-live-person"
          )
        ].find(el =>
          el.querySelector("span")?.textContent.trim() ===
          user.name
        );

        const checkbox =
          row?.querySelector('input[type="checkbox"]');

        if (!checkbox) return;

        checkbox.checked = !checkbox.checked;

        checkbox.dispatchEvent(
          new Event("change", { bubbles: true })
        );

        gsLiveWheelRender();
      });

      gsLiveAvatars.appendChild(button);
    }
  }

  gsLiveToggle.addEventListener("click", () => {
    gsLiveWheel.classList.add("open");
    gsLiveToggle.setAttribute("aria-expanded", "true");
    gsLiveWheelRender();
  });

  gsLiveWheel.querySelector(".gs-live-disc-add")
    .addEventListener("click", () => {
      gsLiveWheel.classList.remove("open");
      state.selectedScanType = "menu";
      renderUsers();
      showScreen("users");
    });

  document.addEventListener("pointerdown", event => {
    if (
      state.screen === "menuScanner" &&
      gsLiveWheel.classList.contains("open") &&
      !gsLiveWheel.contains(event.target)
    ) {
      gsLiveWheel.classList.remove("open");
      gsLiveToggle.setAttribute("aria-expanded", "false");
    }
  });

  gsLiveWheel.addEventListener("pointerdown", event => {
    if (!gsLiveWheel.classList.contains("open")) return;

    gsLiveSwipeStart = {
      x: event.clientX,
      y: event.clientY
    };
  });

  gsLiveWheel.addEventListener("pointerup", event => {
    if (!gsLiveSwipeStart) return;

    const delta = event.clientX - gsLiveSwipeStart.x;
    gsLiveSwipeStart = null;

    if (
      Math.abs(delta) < 32 ||
      selectedUsers().length <= 3
    ) return;

    gsLiveIgnoreClickUntil = Date.now() + 400;

    gsLiveOffset = (
      gsLiveOffset +
      (delta < 0 ? 1 : -1) +
      selectedUsers().length
    ) % selectedUsers().length;

    gsLiveWheelRender();
  });

  document.addEventListener(
    "grub-live-profile-filter-change",
    gsLiveWheelRender
  );

  new MutationObserver(() => {
    if (state.screen === "menuScanner") {
      gsLiveWheelRender();
    } else {
      gsLiveWheel.classList.remove("open");
      gsLiveToggle.setAttribute("aria-expanded", "false");
    }
  }).observe(screens.menuScanner, {
    attributes: true,
    attributeFilter: ["class"]
  });

  gsLiveWheelRender();


  // =============================================
  // LIVE MENU: MATCH THE ORIGINAL PROFILE WHEEL
  // =============================================

  gsLiveWheel.classList.add("gs-profile-enhanced");
  gsLiveWheel.style.touchAction = "none";

  gsLiveWheel.querySelector(".gs-live-disc-arc")
    .classList.add("profile-arc");

  gsLiveAvatars.classList.add("profile-buttons");
  gsLiveToggle.classList.add("gs-profile-bar");
  gsLivePreview.classList.add("gs-profile-bar-photos");

  gsLiveWheel.querySelector(".gs-live-disc-add")
    .classList.add("add-profile");

  const gsLiveArc =
    gsLiveWheel.querySelector(".profile-arc");

  const gsLivePath = gsLiveArc.querySelector("path");

  // Exact original wheel track.
  gsLiveArc.setAttribute("viewBox", "0 0 190 170");

  gsLivePath.setAttribute(
    "d",
    "M 34 158 C 5 87, 39 23, 110 20 C 137 20, 157 29, 178 37"
  );

  // Reuse the real restaurant wheel CSS.
  function gsCopyWheelRules(rules) {
    let output = "";

    for (const rule of rules) {
      if (rule.selectorText?.includes("#profileDisc")) {
        const selector = rule.selectorText
          .replace(
            /#screen-menu(?![\w-])/g,
            "#screen-menu-scanner"
          )
          .replace(
            /#profileDisc\b/g,
            "#gsLiveProfileDisc"
          );

        output += `${selector}{${rule.style.cssText}}\n`;

      } else if (rule.cssRules) {
        const inner = gsCopyWheelRules(rule.cssRules);

        if (inner) {
          const prefix =
            rule.cssText.split("{")[0].trim();

          output += `${prefix}{${inner}}\n`;
        }
      }
    }

    return output;
  }

  let gsSharedWheelRules = "";

  for (const sheet of document.styleSheets) {
    try {
      gsSharedWheelRules +=
        gsCopyWheelRules(sheet.cssRules);
    } catch (_) {
      // Skip cross-origin stylesheets.
    }
  }

  const gsLiveSharedStyle =
    document.createElement("style");

  gsLiveSharedStyle.textContent =
    gsSharedWheelRules;

  document.head.appendChild(gsLiveSharedStyle);

  // Position Live Menu profiles on the same path.
  function gsPositionLiveProfiles(shift = 0) {
    if (!gsLiveWheel.classList.contains("open")) {
      return;
    }

    const beads = [
      ...gsLiveAvatars.querySelectorAll(
        ".profile-button"
      )
    ];

    if (!beads.length) return;

    const fractions = beads.length === 1
      ? [0.5]
      : beads.length === 2
        ? [0.25, 0.75]
        : [0.12, 0.5, 0.88];

    const gap =
      beads.length === 2 ? 0.5 : 0.38;

    const period = gap * beads.length;
    const length = gsLivePath.getTotalLength();
    const svg = gsLiveArc.getBoundingClientRect();
    const wheel = gsLiveWheel.getBoundingClientRect();
    const view = gsLiveArc.viewBox.baseVal;

    beads.forEach((bead, index) => {
      let fraction = fractions[index] + shift;

      if (beads.length > 1) {
        while (fraction < 0) fraction += period;
        while (fraction >= period) fraction -= period;
      }

      const point = gsLivePath.getPointAtLength(
        Math.max(0, Math.min(1, fraction)) * length
      );

      const x =
        svg.left - wheel.left +
        (point.x - view.x) *
        svg.width / view.width -
        bead.offsetWidth / 2;

      const y =
        svg.top - wheel.top +
        (point.y - view.y) *
        svg.height / view.height -
        bead.offsetHeight / 2;

      Object.assign(bead.style, {
        left: `${x}px`,
        top: `${y}px`,
        right: "auto",
        bottom: "auto",
        transform: "none",
        opacity: String(
          fraction < 0 || fraction > 1 ? 0 : 1
        )
      });
    });
  }

  // Use original wheel button styling.
  const gsPreviousLiveWheelRender =
    gsLiveWheelRender;

  gsLiveWheelRender = function () {
    gsPreviousLiveWheelRender();

    gsLiveAvatars
      .querySelectorAll(".gs-live-disc-avatar")
      .forEach((button, index) => {
        const included =
          button.getAttribute("aria-pressed") === "true";

        button.classList.add("profile-button");

        button.classList.toggle(
          "active", index === 0
        );

        button.classList.toggle(
          "current", index === 0
        );

        button.classList.toggle(
          "small", index !== 0
        );

        button.classList.toggle(
          "gs-profile-selected", included
        );

        button.style.backgroundColor = included
          ? "var(--wheel-pink)"
          : "var(--wheel-burgundy)";

        const img = button.querySelector("img");

        img.classList.add("profile-nav-image");

        const circle = document.createElement("span");

        circle.className =
          "profile-main-icon " +
          (included
            ? "profile-has-options"
            : "profile-no-options");

        img.before(circle);
        circle.appendChild(img);

        const badge = button.querySelector(
          ".gs-live-disc-check"
        );

        badge.classList.add(
          "profile-status-icon",
          included ? "ok" : "bad"
        );

        badge.innerHTML = included
          ? '<i class="ph ph-check" aria-hidden="true"></i>'
          : '<i class="ph ph-x" aria-hidden="true"></i>';
      });

    requestAnimationFrame(() => {
      gsPositionLiveProfiles();
    });
  };

  // Keep visual state synchronized with OCR filters.
  document.addEventListener(
    "grub-live-profile-filter-change",
    () => gsLiveWheelRender()
  );

  // Finger-following movement along the fixed track.
  let gsLiveDrag = null;
  let gsLiveAnimation = 0;

  function gsLiveNearestFraction(event) {
    const box = gsLiveArc.getBoundingClientRect();
    const view = gsLiveArc.viewBox.baseVal;

    const x =
      (event.clientX - box.left) *
      view.width / box.width + view.x;

    const y =
      (event.clientY - box.top) *
      view.height / box.height + view.y;

    const length = gsLivePath.getTotalLength();

    let best = 0;
    let nearest = Infinity;

    for (let i = 0; i <= 100; i++) {
      const point = gsLivePath.getPointAtLength(
        length * i / 100
      );

      const distance =
        (point.x - x) ** 2 +
        (point.y - y) ** 2;

      if (distance < nearest) {
        nearest = distance;
        best = i / 100;
      }
    }

    return best;
  }

  gsLiveWheel.addEventListener(
    "pointerdown",
    event => {
      if (
        !gsLiveWheel.classList.contains("open") ||
        selectedUsers().length < 2 ||
        event.target.closest(".gs-live-disc-add")
      ) return;

      cancelAnimationFrame(gsLiveAnimation);

      gsLiveDrag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        at: gsLiveNearestFraction(event),
        shift: 0,
        moved: false
      };
    },
    true
  );

  gsLiveWheel.addEventListener(
    "pointermove",
    event => {
      const drag = gsLiveDrag;

      if (
        !drag ||
        drag.id !== event.pointerId
      ) return;

      const distance = Math.hypot(
        event.clientX - drag.x,
        event.clientY - drag.y
      );

      if (distance > 8) {
        drag.moved = true;
      }

      if (!drag.moved) return;

      const gap =
        selectedUsers().length === 2 ? 0.5 : 0.38;

      drag.shift = Math.max(
        -gap,
        Math.min(
          gap,
          gsLiveNearestFraction(event) - drag.at
        )
      );

      gsPositionLiveProfiles(drag.shift);
      event.preventDefault();
    },
    { capture: true, passive: false }
  );

  function gsSettleLiveProfiles(from, to, direction) {
    const started = performance.now();

    const duration = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches ? 0 : 240;

    function frame(now) {
      const t = duration
        ? Math.min(1, (now - started) / duration)
        : 1;

      const ease = 1 - (1 - t) ** 3;

      gsPositionLiveProfiles(
        from + (to - from) * ease
      );

      if (t < 1) {
        gsLiveAnimation = requestAnimationFrame(frame);

      } else {
        if (direction) {
          gsLiveOffset = (
            gsLiveOffset -
            direction +
            selectedUsers().length
          ) % selectedUsers().length;
        }

        gsLiveWheelRender();
      }
    }

    gsLiveAnimation = requestAnimationFrame(frame);
  }

  gsLiveWheel.addEventListener(
    "pointerup",
    event => {
      const drag = gsLiveDrag;

      if (
        !drag ||
        drag.id !== event.pointerId
      ) return;

      gsLiveDrag = null;

      if (!drag.moved) return;

      gsLiveIgnoreClickUntil =
        Date.now() + 500;

      const gap =
        selectedUsers().length === 2 ? 0.5 : 0.38;

      const direction =
        Math.abs(drag.shift) >= 0.09
          ? Math.sign(drag.shift)
          : 0;

      gsSettleLiveProfiles(
        drag.shift,
        direction * gap,
        direction
      );

      event.stopImmediatePropagation();
    },
    true
  );

  gsLiveWheel.addEventListener(
    "pointercancel",
    event => {
      const drag = gsLiveDrag;

      if (
        !drag ||
        drag.id !== event.pointerId
      ) return;

      gsLiveDrag = null;

      gsSettleLiveProfiles(
        drag.shift, 0, 0
      );
    },
    true
  );

  gsLiveWheelRender();


  // =============================================
  // RECENTS + LIVE MENU MOBILE CLEANUP
  // =============================================

  // Hide the actual filter and its wrapper.
  // The wrapper has inline display:flex !important,
  // which the earlier stylesheet could not override.
  const gsRecentFilter = document.getElementById("gsRecallFilter");
  const gsRecentFilterRow = document.getElementById("gsRecallFilterRightRow");

  if (gsRecentFilter) {
    gsRecentFilter.value = "all";
    gsRecentFilter.dispatchEvent(new Event("change", { bubbles: true }));
    gsRecentFilter.style.setProperty("display", "none", "important");
    gsRecentFilter.setAttribute("aria-hidden", "true");
    gsRecentFilter.tabIndex = -1;
  }

  if (gsRecentFilterRow) {
    gsRecentFilterRow.style.setProperty("display", "none", "important");
    gsRecentFilterRow.hidden = true;
  }

  // Correct the cloned original-wheel rules on Live Menu.
  const gsLiveWheelFixStyle = document.createElement("style");
  gsLiveWheelFixStyle.id = "gs-live-wheel-spacing-fix";
  gsLiveWheelFixStyle.textContent = `
    /* Clear the scanning-status banner on phone screens. */
    #screen-menu-scanner #gsLiveProfileDisc.gs-profile-enhanced {
      right: max(12px, env(safe-area-inset-right)) !important;
      bottom: calc(108px + env(safe-area-inset-bottom)) !important;
    }

    /* Hide the closed white pill when the rotary is open. */
    #screen-menu-scanner #gsLiveProfileDisc.gs-profile-enhanced.open
    .gs-live-disc-toggle.gs-profile-bar {
      display: none !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }

    /* Keep the approved closed pill when the wheel closes. */
    #screen-menu-scanner #gsLiveProfileDisc.gs-profile-enhanced:not(.open)
    .gs-live-disc-toggle.gs-profile-bar {
      display: flex !important;
      visibility: visible !important;
    }
  `;
  document.head.appendChild(gsLiveWheelFixStyle);


  // =============================================
  // CAMERA STATUS BARS + LIVE MENU POSITIONING
  // =============================================

  const gsCameraStatusLayoutStyle =
    document.createElement("style");

  gsCameraStatusLayoutStyle.id =
    "gs-camera-status-layout-v2";

    gsCameraStatusLayoutStyle.textContent = `
    /* BOTH CAMERA STATUS PANELS */
    #screen-camera.active #trackingStatus,
    #screen-menu-scanner #menuCameraStatus {
      position: absolute !important;
      left: 0 !important;
      right: 0 !important;
      width: 100% !important;
      max-width: none !important;
      margin: 0 !important;
      box-sizing: border-box !important;

      display: flex !important;
      align-items: center !important;
      justify-content: center !important;

      min-height: 88px !important;
      padding: 30px 18px 18px !important;

      border: none !important;
      border-radius: 0 !important;
      background: linear-gradient(180deg, #d61f60 0%, #b71d50 100%) !important;

      color: #ffffff !important;
      font: 700 16px/1.35 Arial, sans-serif !important;
      text-align: center !important;
      text-shadow: none !important;
      white-space: normal !important;
      overflow-wrap: anywhere !important;

      box-shadow: none !important;
      z-index: 20 !important;
      pointer-events: none !important;
      transform: none !important;
      overflow: visible !important;
    }

    /* checker strip on top of both status panels */
    #screen-camera.active #trackingStatus::before,
    #screen-menu-scanner #menuCameraStatus::before {
      content: "" !important;
      position: absolute !important;
      top: 0 !important;
      left: 0 !important;
      right: 0 !important;
      height: 16px !important;
      background-image: var(--gs-home-checker) !important;
      background-size: 80px 80px !important;
      background-position: left top !important;
      background-repeat: repeat !important;
      pointer-events: none !important;
    }

    /* LOGO SCANNER: full-width bottom banner */
    #screen-camera.active #trackingStatus {
      bottom: 0 !important;
    }

    /* LIVE MENU: BANNER ATTACHED TO CAMERA */
    #screen-menu-scanner .menu-scanner-page {
      position: relative !important;
      padding-bottom: calc(
        86px + env(safe-area-inset-bottom)
      ) !important;
    }

    /* Old photo controls are no longer used */
    #screen-menu-scanner .menu-scanner-controls {
      display: none !important;
    }

    #screen-menu-scanner .menu-camera-container {
      position: relative !important;
      min-height: 0 !important;
    }

    /* Pink banner stays at the bottom of the camera */
    #screen-menu-scanner #menuCameraStatus,
    #screen-menu-scanner:has(#gsLiveProfileDisc.open)
    #menuCameraStatus {
      position: absolute !important;
      top: auto !important;
      bottom: 0 !important;
      left: 0 !important;
      right: 0 !important;
      width: 100% !important;
      z-index: 20 !important;
    }

    /* Closed profile selector below the banner */
    #screen-menu-scanner
    #gsLiveProfileDisc.gs-profile-enhanced {
      right: max(
        10px, env(safe-area-inset-right)
      ) !important;
      bottom: calc(
        10px + env(safe-area-inset-bottom)
      ) !important;
    }

    /* Expanded wheel clears the pink banner */
    #screen-menu-scanner
    #gsLiveProfileDisc.gs-profile-enhanced.open {
      bottom: calc(
        190px + env(safe-area-inset-bottom)
      ) !important;
    }

    
/* Preserve current video and OCR flag alignment */
#screen-menu-scanner #menuCameraVideo,
#screen-menu-scanner #menuCaptureCanvas,
#screen-menu-scanner #menuARFlagLayer,
#screen-menu-scanner .menu-camera-guide {
  transform: translateY(
    -clamp(30px, 5dvh, 65px)
  ) !important;
}


  `;
  document.head.appendChild(gsCameraStatusLayoutStyle);

  // Move the existing Live Menu status message
  // outside the clipped camera area.
  // Keep its original OCR updates and accessibility.

  
  // LIVE MENU: status and profile disc share
  // the same pink footer below the camera.

  const gsLiveScannerPage =
    screens.menuScanner.querySelector(
      ".menu-scanner-page"
    );

  if (gsLiveScannerPage && menuCameraStatus && gsLiveWheel) {
    const footer = document.createElement("div");
    footer.id = "gsLivePinkFooter";

    gsLiveScannerPage.appendChild(footer);
    footer.append(menuCameraStatus, gsLiveWheel);
  }

  const gsLivePinkFooterStyle =
    document.createElement("style");

  gsLivePinkFooterStyle.id = "gs-live-pink-footer-style";

  
gsLivePinkFooterStyle.textContent = `

/* REMOVE EMPTY BLACK GAP ABOVE LIVE MENU CAMERA */
#screen-menu-scanner #gsLiveScanControls {
  display: none !important;
}


/* LIVE MENU: CAMERA FRAME AND VIDEO ALIGNMENT */

#screen-menu-scanner .menu-scanner-page {
  display: flex !important;
  flex-direction: column !important;
  height: 100% !important;
  min-height: 0 !important;
  padding-bottom: 0 !important;
}

#screen-menu-scanner .menu-camera-container {
  position: relative !important;
  flex: 1 1 0% !important;
  min-height: 0 !important;
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
  border: 0 !important;
  outline: 0 !important;
  box-shadow: none !important;
  background: transparent !important;
  box-sizing: border-box !important;
}

#screen-menu-scanner #menuCameraVideo {
  display: block !important;
  position: absolute !important;
  inset: 0 !important;
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  object-fit: cover !important;
  object-position: center !important;
  border: 0 !important;
  outline: 0 !important;
  box-shadow: none !important;
  transform: none !important;
}

#screen-menu-scanner #menuARFlagLayer,
#screen-menu-scanner #menuCaptureCanvas,
#screen-menu-scanner .menu-camera-guide {
  position: absolute !important;
  inset: 0 !important;
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  border: 0 !important;
  outline: 0 !important;
  box-shadow: none !important;
  transform: none !important;
}

#screen-menu-scanner .menu-camera-guide {
  pointer-events: none !important;
}

#screen-menu-scanner .menu-camera-frame {
  position: absolute !important;
  inset: 0 !important;
  width: 100% !important;
  height: 100% !important;
  border: 0 !important;
  border-radius: 0 !important;
  outline: 0 !important;
  box-shadow: none !important;
}




/* SHARED CAMERA FOOTER HEIGHT: LIVE MENU + LOGO */
:root {
  --gs-camera-footer-height: 88px;
}

#screen-camera.active #trackingStatus {
  height: var(--gs-camera-footer-height) !important;
  min-height: var(--gs-camera-footer-height) !important;
  box-sizing: border-box !important;
}

#screen-menu-scanner #gsLivePinkFooter {
  position: relative !important;
  z-index: 10 !important;
  display: flex !important;
  flex-direction: column !important;
  flex: 0 0 var(--gs-camera-footer-height) !important;
  height: var(--gs-camera-footer-height) !important;
  min-height: var(--gs-camera-footer-height) !important;
  max-height: var(--gs-camera-footer-height) !important;
  width: 100% !important;
  box-sizing: border-box !important;
  overflow: visible !important;
  background: linear-gradient(180deg, #d61f60, #b71d50) !important;
}


/* STATUS TEXT AT TOP OF PINK FOOTER */
#screen-menu-scanner #gsLivePinkFooter
#menuCameraStatus,
#screen-menu-scanner:has(#gsLiveProfileDisc.open)
#gsLivePinkFooter #menuCameraStatus {
  position: relative !important;
  inset: auto !important;
  flex: 0 0 auto !important;
  width: 100% !important;
  min-height: 65px !important;
  height: auto !important;
  padding: 27px 12px 8px !important;
  margin: 0 !important;
  box-sizing: border-box !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  transform: none !important;
  z-index: 1 !important;
}


/* KEEP STATUS CENTERED WHETHER DISC IS OPEN OR CLOSED */
#screen-menu-scanner #gsLivePinkFooter #menuCameraStatus,
#screen-menu-scanner #gsLivePinkFooter:has(#gsLiveProfileDisc.open)
#menuCameraStatus {
  width: 100% !important;
  max-width: 100% !important;
  min-height: 62px !important;
  padding: 24px 12px 6px !important;
  
font: 700 16px/1.35 Arial, sans-serif !important;

  text-align: center !important;
  justify-content: center !important;
}

/* MAKE EXPANDED LIVE MENU DISC FIT UNDER THE TEXT */
@media (max-width: 600px) {
  #screen-menu-scanner #gsLivePinkFooter
  #gsLiveProfileDisc.gs-profile-enhanced.open {
    width: 158px !important;
    height: 126px !important;
  }

  #screen-menu-scanner #gsLivePinkFooter
  #gsLiveProfileDisc.open .gs-live-disc-arc {
    width: 158px !important;
    height: 126px !important;
  }

  #screen-menu-scanner #gsLivePinkFooter
  #gsLiveProfileDisc.open .gs-live-disc-avatar.profile-button {
    width: 54px !important;
    height: 54px !important;
    padding: 3px !important;
    border-width: 5px !important;
  }

  #screen-menu-scanner #gsLivePinkFooter
  #gsLiveProfileDisc.open .gs-live-disc-avatar .profile-main-icon {
    width: 42px !important;
    height: 42px !important;
  }

  #screen-menu-scanner #gsLivePinkFooter
  #gsLiveProfileDisc.open .gs-live-disc-add {
    width: 55px !important;
    height: 55px !important;
    font-size: 28px !important;
  }
}


/* PROFILE WHEEL: BOTTOM-RIGHT OVER THE LIVE CAMERA */
#screen-menu-scanner #gsLivePinkFooter
#gsLiveProfileDisc.gs-profile-enhanced,
#screen-menu-scanner #gsLivePinkFooter
#gsLiveProfileDisc.gs-profile-enhanced.open {
  position: absolute !important;
  top: auto !important;
  left: auto !important;
  right: max(12px, env(safe-area-inset-right)) !important;
  bottom: calc(100% + 12px) !important;
  z-index: 1200 !important;
}

/* KEEP CAMERA STATUS TEXT STATIONARY */

#screen-camera.active #trackingStatus,
#screen-menu-scanner #gsLivePinkFooter #menuCameraStatus {
  position: absolute !important;
  left: 0 !important;
  right: 0 !important;
  width: 100% !important;

  height: 88px !important;
  min-height: 88px !important;
  max-height: 88px !important;
  box-sizing: border-box !important;

  margin: 0 !important;
  padding: 16px 12px 0 !important;

  display: flex !important;
  align-items: center !important;
  justify-content: center !important;

  text-align: center !important;
  font: 700 16px/1.35 Arial, sans-serif !important;
  transform: none !important;
}

/* SCAN LOGO */
#screen-camera.active #trackingStatus {
  top: auto !important;
  bottom: 0 !important;
}

/* LIVE MENU */
#screen-menu-scanner #gsLivePinkFooter #menuCameraStatus {
  top: 0 !important;
  bottom: auto !important;
  background: transparent !important;
}
`;

// ==========================================
// LIVE MENU: GROUP FLAGS OR HIGHLIGHT WORDS
// ==========================================

const gsLiveExtraTerms = {
  vegan: /\b(meat|lamb|turkey|duck|veal|prosciutto|pancetta|sausage|pepperoni|salami|chorizo|feta|brie|cheddar|gouda|gruyere|gorgonzola|mascarpone|whey|casein|ghee|lard|gelato|aioli)\b/i,

  nutSafe: /\b(nut|nuts|macadamias?|brazil\s+nuts?|pine\s+nuts?)\b/i,

  glutenFree: /\b(orzo|ravioli|tortellini|gnocchi|croutons?|panko|farro|spelt)\b/i,

  seafoodSafe: /\b(sardines?|cod|haddock|squid|calamari|octopus|trout)\b/i
};

const gsLiveSelectedProfiles = () =>
  selectedUsers().filter(person =>
    !window.GrubLiveScan ||
    typeof window.GrubLiveScan.includesUser !== "function" ||
    window.GrubLiveScan.includesUser(person.name)
  );

function gsLiveConflicts(text, profiles) {
  const cleaned = String(text || "")

  .replace(/\bsca[l1i]{2}[o0]p[s5]?\b/gi, "scallops")

    .replace(
      /\b(?:vegan|plant[- ]based)\s+(?:chicken|beef|pork|fish|cheese|meat|milk|mayo)\b/gi,
      "plant substitute"
    )
    .replace(
      /\b(?:coconut|oat|soy|rice)\s+milk\b/gi,
      "plant beverage"
    )
    .replace(
      /\balmond\s+milk\b/gi,
      "almond"
    )
    .replace(
      /\b(?:dairy[- ]free)\s+cheese\b/gi,
      "plant substitute"
    )
    .replace(
      /\b(?:nut[- ]free|no nuts)\b/gi,
      "without allergens"
    );

  return profiles.filter(person =>
    !person.requiresVerification &&
    (person.filters || []).some(filter =>
      gsScreeningPatterns[filter]?.test(cleaned) ||
      gsLiveExtraTerms[filter]?.test(cleaned)
    )
  );
}

function gsLiveKey(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

// Replace the final live warning renderer.
renderMenuARFlags = function (
  data,
  imageWidth,
  imageHeight
) {
  clearMenuARFlags();

  const people = gsLiveSelectedProfiles();
  const text = String(data?.text || "");
  const bounds = getMenuVideoBounds(
    imageWidth,
    imageHeight
  );

  const warnings = [];

  const words = getOCRWords(data)
    .filter(word =>
      word?.bbox &&
      word?.text?.trim() &&
      (
        Number(word.confidence ?? 100) >= 35 ||
        (
          Number(word.confidence ?? 100) >= 18 &&
          /^sca[l1i]{2}[o0]p[s5]?[.,!?]*$/i.test(word.text.trim())
        )
      ) &&
      word.bbox.x1 > word.bbox.x0 &&
      word.bbox.y1 > word.bbox.y0
    )
    .sort((a, b) =>
      a.bbox.y0 - b.bbox.y0 ||
      a.bbox.x0 - b.bbox.x0
    );

  // Remove duplicate OCR words from overlapping scans.
  const unique = words.filter(
    (word, i) =>
      !words.slice(0, i).some(other =>
        gsLiveKey(other.text) ===
          gsLiveKey(word.text) &&
        Math.abs(
          other.bbox.x0 - word.bbox.x0
        ) < 10 &&
        Math.abs(
          other.bbox.y0 - word.bbox.y0
        ) < 10
      )
  );

  // Group OCR words into visible menu lines.
  const rows = [];

  unique.forEach(word => {
    const cy =
      (word.bbox.y0 + word.bbox.y1) / 2;

    const h =
      word.bbox.y1 - word.bbox.y0;

    let row = rows.find(r =>
      Math.abs(r.cy - cy) <=
      Math.max(
        8,
        Math.min(r.h, h) * 0.65
      )
    );

    if (!row) {
      row = { cy, h, words: [] };
      rows.push(row);
    }

    row.words.push(word);
  });

  rows.forEach(row =>
    row.words.sort(
      (a, b) =>
        a.bbox.x0 - b.bbox.x0
    )
  );

  const xy = bbox => ({
    x: bounds.left +
      bbox.x0 * bounds.scale,

    y: bounds.top +
      bbox.y0 * bounds.scale,

    w: (bbox.x1 - bbox.x0) *
      bounds.scale,

    h: (bbox.y1 - bbox.y0) *
      bounds.scale
  });

  // ========================================
  // ONE PROFILE: RED INGREDIENT HIGHLIGHTS
  // ========================================

  if (people.length === 1) {
    for (const row of rows) {
      row.words.forEach((word, i) => {
        const previous =
          row.words[i - 1]?.text || "";

        if (
          !gsLiveConflicts(
            word.text,
            people
          ).length
        ) return;

        // Avoid obvious vegan substitute false flags.
        if (
          /^(vegan|plant[- ]based)$/i.test(previous) &&
          /^(chicken|beef|pork|fish|meat|cheese|milk|mayo)$/i.test(word.text)
        ) return;

        if (
          /^(coconut|oat|soy|rice|almond)$/i.test(previous) &&
          /^milk$/i.test(word.text)
        ) return;

        const p = xy(word.bbox);

        if (
          p.x + p.w <= 0 ||
          p.y + p.h <= 0 ||
          p.x >= bounds.width ||
          p.y >= bounds.height
        ) return;

// Restore original solid burgundy highlights
const mark = document.createElement("span");

mark.className = "gs-live-ingredient-highlight";
mark.textContent = word.text;

mark.title = `Possible conflict for ${people[0].name}`;

mark.style.cssText =
  "position:absolute;z-index:35;pointer-events:none;" +
  "box-sizing:border-box;display:flex;" +
  "align-items:center;justify-content:center;" +
  "overflow:hidden;white-space:nowrap;" +
  "border:2px solid #d68ab3;border-radius:6px;" +
  "background:#7a1f4d;color:#ffffff;" +
  "font-family:Arial,sans-serif;font-weight:900;" +
  "text-shadow:none;" +
  "box-shadow:0 3px 8px rgba(0,0,0,.28);";

const fontSize = Math.max(11, Math.min(18, p.h * 0.72));

mark.style.fontSize = `${fontSize}px`;
mark.style.lineHeight = "1.1";
mark.style.padding = "3px 6px";
mark.style.width = "max-content";
mark.style.height = "auto";
mark.style.minHeight = `${Math.max(19, p.h)}px`;
mark.style.maxWidth = `${Math.max(30, bounds.width - 8)}px`;

menuARFlagLayer.append(mark);

mark.style.left = `${Math.max(4, Math.min(
  p.x - 3,
  bounds.width - mark.offsetWidth - 4
))}px`;

mark.style.top = `${Math.max(4, Math.min(
  p.y - (mark.offsetHeight - p.h) / 2,
  bounds.height - mark.offsetHeight - 4
))}px`;

warnings.push({
  word: word.text,
  profiles: [people[0].name]
});
});
}
}

  // ========================================
  // MULTIPLE PROFILES: ONE BADGE PER DISH
  // ========================================

  else if (people.length > 1) {
    const analysis =
      gsAnalyzeRecognizedMenu(text);

    gsMenuAudit.analysis = analysis;
    gsMenuAudit.text = text;

    const usedRows = new Set();
    const occupied = [];

    for (const dish of analysis.items) {
      const affected = gsLiveConflicts(
        dish.name + " " + dish.description,
        people
      );

      if (!affected.length) continue;

     
      // Match hyphenated titles whether OCR reads
      // PAN-SEARED as one word or two.
      const titleWords =
        dish.name.match(/[\p{L}\p{N}]+/gu) || [];

      const compactTitleWords = dish.name
        .split(/\s+/)
        .map(gsLiveKey);

      const tokens = [...new Set([
        ...titleWords.map(gsLiveKey),
        ...compactTitleWords
      ])].filter(token =>
        token.length >= 3 &&
        !["and", "with", "the"].includes(token)
      )
        .map(gsLiveKey)
        .filter(token =>
          token.length >= 3 &&
          !["and", "with", "the"].includes(token)
        );

      if (!tokens.length) continue;

      const choices = rows
        .map(row => {
          const matches =
            row.words.filter(word =>
              tokens.includes(
                gsLiveKey(word.text)
              )
            );

          return {
            row,
            matches,
            score: new Set(
              matches.map(word =>
                gsLiveKey(word.text)
              )
            ).size
          };
        })
        .filter(choice =>
          choice.score >=
            Math.min(2, tokens.length) &&
          !usedRows.has(choice.row)
        );

      choices.sort(
        (a, b) => b.score - a.score
      );

      const choice = choices[0];

      if (!choice) continue;

      usedRows.add(choice.row);

      // Build one combined badge.
      const badge =
        document.createElement("div");

      badge.className =
        "gs-live-dish-badge";

        badge.style.cssText =
        "position:absolute;z-index:35;" +
        "display:flex;align-items:center;gap:3px;" +
        "padding:3px 5px;" +
        "border-radius:999px;" +
        "background:#381226;" +
        "border:2px solid #ff2b4b;" +
        "box-shadow:0 3px 8px #0009;" +
        "white-space:nowrap;" +
        "pointer-events:none;" +
        "box-sizing:border-box;" +
        "visibility:hidden;";

      const flag =
        document.createElement("span");

      flag.textContent = "🚩";
      flag.style.fontSize = "17px";

      badge.append(flag);

      // Attach every affected profile picture.
      affected.forEach(person => {
        const photo =
          document.createElement("img");

        photo.src =
          person.image || gsDefaultAvatar;

        photo.alt = person.name;

        photo.style.cssText =
          "width:25px;" +
          "height:25px;" +
          "flex:0 0 25px;" +
          "border-radius:50%;" +
          "border:2px solid white;" +
          "object-fit:cover;";

        photo.onerror = () => {
          photo.onerror = null;
          photo.src = gsDefaultAvatar;
        };

        badge.append(photo);
      });

      badge.title =
        "Possible conflict: " +
        dish.name +
        " for " +
        affected.map(person =>
          person.name
        ).join(", ");

      badge.setAttribute(
        "aria-label",
        badge.title
      );

      menuARFlagLayer.append(badge);

      const w =
        badge.offsetWidth ||
        40 + 29 * affected.length;

      const h =
        badge.offsetHeight || 36;

      const rightEdge = Math.max(
        ...choice.matches.map(
          word => word.bbox.x1
        )
      );

      const leftEdge = Math.min(
        ...choice.matches.map(
          word => word.bbox.x0
        )
      );

      const y =
        bounds.top +
        choice.row.cy * bounds.scale -
        h / 2;

      const xRight =
        bounds.left +
        rightEdge * bounds.scale + 6;

      const xLeft =
        bounds.left +
        leftEdge * bounds.scale -
        w - 6;

      const x =
        xRight + w <= bounds.width - 4
          ? xRight
          : xLeft >= 4
            ? xLeft
            : Math.max(
                4,
                bounds.width - w - 4
              );

      const boundedY = Math.max(
        4,
        Math.min(
          bounds.height - h - 4,
          y
        )
      );

      // Prevent multiple badges on top of each other.
      if (
        occupied.some(other =>
          Math.abs(
            other - boundedY
          ) < h * 0.7
        )
      ) {
        badge.remove();
        continue;
      }

      badge.style.left =
        Math.max(
          4,
          Math.min(
            bounds.width - w - 4,
            x
          )
        ) + "px";

      badge.style.top =
        boundedY + "px";

      badge.style.visibility =
        "visible";

      occupied.push(boundedY);

      warnings.push({
        word: dish.name,
        profiles: affected.map(
          person => person.name
        )
      });
    }
  }

  gsMenuAudit.warnings = warnings;
  lastDetectedMenuWarnings = warnings;

  return warnings.length;
};
  document.head.appendChild(gsLivePinkFooterStyle);

// FIVE NEW REGIONAL RESTAURANTS
// Conservative dietary flags until all ingredients are verified.

const gsNewRestaurantRows = [
  {
    address: "7031 Rue Jarry E, Anjou, QC H1J 1G3, Canada",
    restaurant: {
      name: "Il Pazzesco",
      
logo: BASE + "ilpazesco.png",

      demoCompatibilityUnverified: true,
      meals: [
        {
          name: "Caprese Pizza",
          ingredients: [
            { name: "Mozzarella di Bufala" },
            { name: "Basil" },
            { name: "Tomato sauce" }
          ]
        },
        {
          name: "Escargots Pazzesco",
          glutenFree: true,
          ingredients: [
            { name: "Escargots" },
            { name: "Mushrooms" },
            { name: "Shallots" },
            { name: "Rosé sauce" }
          ]
        },
        {
          name: "Polipo alla Griglia",
          glutenFree: true,
          ingredients: [
            { name: "Octopus" },
            { name: "Red onions" },
            { name: "Capers" },
           
            { name: "Olive oil" }
          ]
        },
        {
          name: "Pomodori",
          vegan: true,
          glutenFree: true,
          ingredients: [
            { name: "Tomatoes" },
            { name: "Onions" },
            { name: "Olive oil" }
          ]
        }
      ]
    }
    },
  {
    address: "69-35 Astoria Blvd N, Queens, NY 11370, USA",
    restaurant: {
      name: "Jackson Hole Diner",
      logo: BASE + "jascksonhole.png",
      demoCompatibilityUnverified: true,
      meals: [
       
        { name: "7oz Burger" },
        
{
  name: "French Fries",
  nutSafe: false, // Allergy safety not verified.
  ingredients: [
    { name: "Potatoes" },
    { name: "Frying oil (type not confirmed)" },
    { name: "Seasoning (not confirmed)" }
  ]
},

       
{
  name: "Milkshake",
  vegan: false,
  nutSafe: false,
  ingredients: [
    { name: "Vanilla ice cream" },
    { name: "Banana" },
    { name: "Peanut butter" },
    { name: "Caramel sauce" }
  ]
},

        {
          name: "Season Fruit Salad",
          vegan: true,
          ingredients: [
            { name: "Strawberries" },
            { name: "Blueberries" },
            { name: "Bananas" }
          ]
        }
      ]

    }
  },
  {
    address: "386 Flatbush Avenue Extension, Brooklyn, NY 11201, USA",
    restaurant: {
      name: "Junior's Restaurant & Bakery",
      logo: BASE + "junior.png",
      demoCompatibilityUnverified: true,
      meals: [
        { name: "Original New York Cheesecake" },
        { name: "Matzoh Ball Soup" },
        { name: "Reuben Sandwich" }
      ]
    }
  },
  {
    address: "341 Grove St, Jersey City, NJ 07302, USA",
    restaurant: {
      name: "Órale Mexican Kitchen",
      logo: BASE + "orale.png",
      demoCompatibilityUnverified: true,
      meals: [
        {
          name: "Guacamole Casa",
          vegan: true,
          ingredients: [
            { name: "Avocado" },
            { name: "Onion" },
            { name: "Tomato" },
            { name: "Cilantro" },
            { name: "Serrano" },
            { name: "Sea salt" }
          ]
        },
        {
          name: "Vegetariano Tacos",
          vegan: true,
          ingredients: [
            { name: "Seitan (wheat)" },
            { name: "Rajas" },
            { name: "Garlic" },
            { name: "Soy" },
            { name: "Chipotle" }
          ]
        },
        {
          name: "Brisket Nachos",
          ingredients: [
            { name: "Braised brisket" },
            { name: "Cheddar" },
            { name: "Black beans" },
            { name: "Crema" }
          ]
        }
      ]
    }
  },
  {
    address: "524 Port Richmond Ave, Staten Island, NY 10302, USA",
    restaurant: {
      name: "Denino's Pizzeria & Tavern",
      logo: BASE + "deninos.jpeg",      
      demoCompatibilityUnverified: true,
      meals: [
        { name: "Cheese Pizza" },
        { name: "Fried Calamari" },
        { name: "Chicken Parm Hero" }
      ]
    }
  }
];


 // BULK MENU AUDIT: additional menu items and ingredient details.
 // Allergy safety remains unverified until confirmed by restaurant.
 const gsMenuAuditUpdates = {
  "Il Pazzesco": {
    update: {},
    add: [
      {
        name: "Mista",
        glutenFree: true,
        // Dressing not confirmed, so vegan status is not verified.
        ingredients: [{ name: "Mixed lettuces" }]
      }
    ]
  },

  "Jackson Hole Diner": {
    update: {
      "7oz Burger": {
        ingredients: [
          { name: "7oz burger patty (beef, turkey or veggie choice)" },
          { name: "Bun (confirm ingredients)" },
          { name: "Toppings vary by order" }
        ]
      }
    },
    add: [
      {
        name: "Garden Salad",
        ingredients: [
          { name: "Mixed greens" },
          { name: "Tomatoes" },
          { name: "Green peppers" },
          { name: "Onions" },
          { name: "Cucumbers" },
          { name: "Carrots" },
          { name: "Red cabbage" },
          { name: "Herb croutons" },
          { name: "Dressing (choice not confirmed)" }
        ]
      }
    ]
  },

  "Junior's Restaurant & Bakery": {
    update: {
      "Original New York Cheesecake": {
        ingredients: [
          { name: "Cream cheese (milk)" },
          { name: "Heavy cream (milk)" },
          { name: "Eggs" },
          { name: "Sugar" },
          { name: "Sponge cake (wheat, eggs)" },
          { name: "Additional ingredients not shown" }
        ]
      },
      "Matzoh Ball Soup": {
        ingredients: [
          { name: "Matzo meal (wheat)" },
          { name: "Eggs" },
          { name: "Soup broth (confirm preparation)" }
        ]
      },
      "Reuben Sandwich": {
        ingredients: [
          { name: "Corned beef" },
          { name: "Rye bread (wheat)" },
          { name: "Swiss cheese (milk)" },
          { name: "Sauerkraut" },
          { name: "Dressing (verify ingredients)" }
        ]
      }
    },
    add: [
      {
        name: "Garden Salad",
        ingredients: [
          { name: "Mixed vegetables (specific ingredients not listed)" },
          { name: "Dressing (not verified)" }
        ]
      },
      {
        name: "Fresh Cut Fruit Cup",
        vegan: true,
        ingredients: [
          { name: "Fresh cut fruit (varieties vary)" }
        ]
      }
    ]
  },

  "Órale Mexican Kitchen": {
    update: {
      "Brisket Nachos": {
        ingredients: [
          { name: "Slow-braised brisket tinga" },
          { name: "Yellow habanero salsa" },
          { name: "Cheddar (milk)" },
          { name: "Black beans" },
          { name: "Radish" },
          { name: "Crema (milk)" },
          { name: "Pico de gallo" },
          { name: "Nacho chips (ingredients not verified)" }
        ]
      }
    },
    add: [
      {
        name: "Mestiza Ranchera Enchiladas",
        vegan: true,
        ingredients: [
          { name: "Soy and garlic seitan (wheat)" },
          { name: "Rajas" },
          { name: "Salsa mestiza ranchera" },
          { name: "Vegan crema" },
          { name: "Avocado" }
        ]
      },
      {
        name: "Brussels Sprouts",
        ingredients: [
          { name: "Brussels sprouts" },
          { name: "Salt" },
          { name: "Pepper" },
          { name: "Cooking fat not confirmed" }
        ]
      }
    ]
  },

  "Denino's Pizzeria & Tavern": {
    update: {
      "Cheese Pizza": {
        name: "Pepperoni Cheese Pie",
        ingredients: [
          { name: "Pizza dough (wheat)" },
          { name: "Tomato sauce" },
          { name: "Cheese (milk)" },
          { name: "Pepperoni (meat)" }
        ]
      },
      "Fried Calamari": {
        ingredients: [
          { name: "Calamari (molluscan shellfish)" },
          { name: "Breading and frying oil (not verified)" }
        ]
      },
      "Chicken Parm Hero": {
        name: "Chicken Hero",
        ingredients: [
          { name: "Chicken" },
          { name: "Hero roll (wheat)" },
          { name: "Sauce and toppings (not verified)" }
        ]
      }
    },
    add: [
      {
        name: '12" Gluten Free Pie',
        glutenFree: true,
        ingredients: [
          { name: "Gluten-free pizza crust" },
          { name: "Tomato sauce" },
          { name: "Cheese (milk)" }
        ]
      },
      {
        name: "House Salad",
        ingredients: [
          { name: "Romaine" },
          { name: "Grape tomatoes" },
          { name: "Red cabbage" },
          { name: "Carrots" },
          { name: "Red onions" },
          { name: "Dressing (not verified)" }
        ]
      }
    ]
  }
};

for (const { restaurant } of gsNewRestaurantRows) {
  const changes = gsMenuAuditUpdates[restaurant.name];
  if (!changes) continue;

  for (const meal of restaurant.meals) {
    Object.assign(meal, changes.update[meal.name] || {});
  }

  for (const newMeal of changes.add) {
    if (!restaurant.meals.some(
      meal => meal.name === newMeal.name
    )) {
      restaurant.meals.push(newMeal);
    }
  }
}

 // MORE VEGAN MENU OPTIONS FOR JAMIE
 // Ingredient-based prototype classifications.
 // Restaurant preparation and cross-contact are unverified.

 for (const { restaurant } of gsNewRestaurantRows) {
  const meal = name =>
    restaurant.meals.find(item => item.name === name);

  if (restaurant.name === "Il Pazzesco") {
    Object.assign(meal("Mista"), {
      name: "Mista (plain, no dressing)",
      vegan: true,
      ingredients: [
        { name: "Assortment of lettuces" }
      ]
    });
  }

  if (restaurant.name === "Jackson Hole Diner") {
    Object.assign(meal("Garden Salad"), {
      name: "Garden Salad (no croutons or dressing)",
      vegan: true,
      ingredients: [
        { name: "Mixed mesclun greens" },
        { name: "Tomatoes" },
        { name: "Green peppers" },
        { name: "Onions" },
        { name: "Cucumbers" },
        { name: "Carrots" },
        { name: "Red cabbage" }
      ]
    });
  }

  if (restaurant.name === "Junior's Restaurant & Bakery") {
    Object.assign(meal("Garden Salad"), {
      name: "Garden Salad (plain, no dressing)",
      vegan: true,
      ingredients: [
        { name: "Garden vegetables (selection varies)" }
      ]
    });
  }

  if (restaurant.name === "Denino's Pizzeria & Tavern") {
    Object.assign(meal("Chicken Hero"), {
      name: "Penne Garlic and Oil",
      vegan: true,
      ingredients: [
        { name: "Penne pasta (check egg content)" },
        { name: "Extra virgin olive oil" },
        { name: "Garlic" },
        { name: "Parsley" }
      ]
    });

    Object.assign(meal("House Salad"), {
      name: "House Salad (no dressing)",
      vegan: true
    });
  }
}

 // EXTRA VEGAN OPTIONS FOR A VARIED MEAL COUNT
 // Ingredient-based prototype classifications.
 // Confirm preparation with each restaurant.

 const gsExtraVeganMeals = {
  "Il Pazzesco": [
    {
      name: "Penne Arrabbiata (no cheese, egg-free pasta)",
      vegan: true,
      ingredients: [
        { name: "Penne pasta (request egg-free)" },
        { name: "Hot peppers" },
        { name: "White wine" },
        { name: "Tomato sauce" },
        { name: "No cheese requested" }
      ]
    }
  ],

  "Jackson Hole Diner": [
    {
      name: "Homemade Vegetable Soup",
      vegan: true,
      ingredients: [
        { name: "Garden vegetables" },
        { name: "Peas" },
        { name: "Carrots" },
        { name: "Tomatoes" },
        { name: "Broth (verify preparation)" }
      ]
    },
    {
      name: "Fresh Broccoli (plain)",
      vegan: true,
      ingredients: [
        { name: "Steamed broccoli" },
        { name: "No butter or cheese requested" }
      ]
    }
  ],

  "Denino's Pizzeria & Tavern": [
    {
      name: "Penne Marinara (no cheese, egg-free pasta)",
      vegan: true,
      ingredients: [
        { name: "Penne pasta (request egg-free)" },
        { name: "Marinara tomato sauce" },
        { name: "Garlic" },
        { name: "Fresh basil" },
        { name: "No cheese requested" }
      ]
    }
  ]
};

for (const { restaurant } of gsNewRestaurantRows) {
  for (const newMeal of gsExtraVeganMeals[restaurant.name] || []) {
    if (!restaurant.meals.some(
      meal => meal.name === newMeal.name
    )) {
      restaurant.meals.push(newMeal);
    }
  }
}


 // LIMIT THE FIVE NEW RESTAURANTS TO FIVE MEALS EACH
 // Preserve every existing 3D model and the compatibility formula.

 const gsMealsToRemove = {
  "Il Pazzesco": [
    "Escargots Pazzesco"
  ],
  "Jackson Hole Diner": [
    "Homemade Vegetable Soup",
    "Fresh Broccoli (plain)"
  ],
  "Denino's Pizzeria & Tavern": [
    "Fried Calamari"
  ]
};

for (const { restaurant } of gsNewRestaurantRows) {
  const excluded = new Set(
    gsMealsToRemove[restaurant.name] || []
  );

  restaurant.meals = restaurant.meals.filter(
    meal => !excluded.has(meal.name)
  );

  // Conditional vegan preparation, not restaurant verified.
  if (restaurant.name === "Órale Mexican Kitchen") {
    const sprouts = restaurant.meals.find(
      meal => meal.name === "Brussels Sprouts"
    );

    if (sprouts) {
      Object.assign(sprouts, {
        name: "Brussels Sprouts (request no butter)",
        vegan: true,
        ingredients: [
          { name: "Brussels sprouts" },
          { name: "Salt" },
          { name: "Pepper" },
          {
            name: "Request vegetable oil, no butter (verify with staff)"
          }
        ]
      });
    }
  }
}
 

 // AUDITED INGREDIENTS: FIVE NEW RESTAURANTS
 // Menu highlights only, not full allergen declarations.

 const gsAuditedIngredients = {
  "Il Pazzesco": {
    "Caprese Pizza": [
      "Pizza crust (wheat)",
      "Buffalo mozzarella (milk)",
      "Basil",
      "Tomato sauce"
    ],
    "Polipo alla Griglia": [
      "Grilled octopus (mollusk)",
      "Red onions",
      "Capers",
      "Olive oil"
    ],
    "Pomodori": [
      "Tomatoes",
      "Onions",
      "Olive oil"
    ],
    "Mista (plain, no dressing)": [
      "Assorted lettuces"
    ],
    "Penne Arrabbiata (no cheese, egg-free pasta)": [
      "Penne pasta (wheat; egg status unknown)",
      "Hot peppers",
      "White wine",
      "Tomato sauce"
    ]
  },

  "Jackson Hole Diner": {
    "7oz Burger": [
      "7 oz burger patty (standard beef version)",
      "Burger bun (typically wheat)",
      "Toppings vary"
    ],
    "French Fries": [
      "Potatoes",
      "Frying oil (type unknown)",
      "Seasoning (recipe unknown)"
    ],
    "Milkshake": [
      "Vanilla ice cream (milk)",
      "Banana",
      "Peanut butter (peanuts)",
      "Caramel sauce"
    ],
    "Season Fruit Salad": [
      "Seasonal fresh fruit (selection varies)"
    ],
    "Garden Salad (no croutons or dressing)": [
      "Mesclun greens",
      "Tomatoes",
      "Green peppers",
      "Raw onions",
      "Cucumbers",
      "Red cabbage",
      "Shredded carrots"
    ]
  },

  "Junior's Restaurant & Bakery": {
    "Original New York Cheesecake": [
      "Cream cheese (milk)",
      "Cream (milk)",
      "Eggs",
      "Sugar",
      "Sponge cake base (wheat, eggs)"
    ],
    "Matzoh Ball Soup": [
      "Matzo meal (wheat)",
      "Eggs",
      "Soup broth (recipe unverified)"
    ],
    "Reuben Sandwich": [
      "Corned beef (standard version)",
      "Rye bread (wheat)",
      "Swiss cheese (milk)",
      "Sauerkraut",
      "Dressing (recipe unverified)"
    ],
    "Garden Salad (plain, no dressing)": [
      "Garden vegetables (selection varies)"
    ],
    "Fresh Cut Fruit Cup": [
      "Fresh cut fruit (selection varies)"
    ]
  },

  "Órale Mexican Kitchen": {
    "Guacamole Casa": [
      "Avocado",
      "Onion",
      "Tomato",
      "Cilantro",
      "Serrano",
      "Sea salt"
    ],
    "Vegetariano Tacos": [
      "Seitan (wheat)",
      "Garlic",
      "Soy",
      "Chipotle",
      "Rajas",
      "Tortillas (type unknown)"
    ],
    "Brisket Nachos": [
      "Braised brisket tinga",
      "Yellow habanero salsa",
      "Cheddar (milk)",
      "Black beans",
      "Radish",
      "Crema (milk)",
      "Pico de gallo",
      "Nacho chips (recipe unknown)"
    ],
    "Mestiza Ranchera Enchiladas": [
      "Garlic and soy seitan chorizo (wheat, soy)",
      "Rajas",
      "Mestiza ranchera salsa",
      "Vegan crema",
      "Avocado",
      "Tortillas (type unknown)"
    ],
    "Brussels Sprouts (request no butter)": [
      "Brussels sprouts",
      "Salt",
      "Pepper"
    ]
  },

  "Denino's Pizzeria & Tavern": {
    
    "Pepperoni Cheese Pie": [
      "Pizza crust (wheat)",
      "Cheese (milk)",
      "Tomato sauce",
      "Pepperoni (meat)"
    ],

    "Penne Garlic and Oil": [
      "Penne pasta (wheat; egg status unknown)",
      "Extra virgin olive oil",
      "Sautéed garlic",
      "Fresh parsley"
    ],
    '12" Gluten Free Pie': [
      "Gluten-free pizza crust (menu claim)",
      "Cheese (milk)",
      "Tomato sauce"
    ],
    "House Salad (no dressing)": [
      "Mixed salad vegetables (exact selection unverified)"
    ],
    "Penne Marinara (no cheese, egg-free pasta)": [
      "Penne pasta (wheat; egg status unknown)",
      "Marinara sauce (tomatoes, garlic, basil)"
    ]
  }
};

const gsAuditedSources = {
  "Il Pazzesco":
    "https://ilpazzesco.com/en/menu/",
  "Jackson Hole Diner":
    "https://www.chownow.com/order/10347/locations/18776",
  "Junior's Restaurant & Bakery":
    "https://order.toasttab.com/online/juniors-brooklyn-386-flatbush-avenue-extension",
  "Órale Mexican Kitchen":
    "https://orderonline-jc.oralemk.com/menu",
  "Denino's Pizzeria & Tavern":
    "https://order.online/en-US/store/deninos-pizzeria-29937772"
};

const gsAuditedNotes = {
  "Milkshake":
    "Contains peanuts and milk. Not suitable for a peanut allergy.",

  "Polipo alla Griglia":
    "Contains octopus. The restaurant marks the dish gluten-free, but cross-contact is unknown.",

  "Penne Arrabbiata (no cheese, egg-free pasta)":
    "The sauce includes white wine. Egg-free pasta and no cheese are requested modifications, not confirmed.",

  "Garden Salad (no croutons or dressing)":
    "The regular salad contains croutons; ask staff to omit croutons and dressing.",

  "Garden Salad (plain, no dressing)":
    "No dressing is a modification. Exact vegetable selection is unverified.",

  "Vegetariano Tacos":
    "Seitan contains wheat; soy is also listed. Not suitable for a gluten-free diet.",

  "Mestiza Ranchera Enchiladas":
    "Contains wheat and soy seitan; tortilla and sauce details require confirmation.",

  "Brisket Nachos":
    "Contains meat and dairy; chips and sauces need ingredient verification.",

  "Brussels Sprouts (request no butter)":
    "The menu lists salt and pepper but not cooking fat. Vegan status is unconfirmed, even with a no-butter request.",

  '12" Gluten Free Pie':
    "The restaurant lists gluten-free pizza, but preparation and seafood cross-contact are not verified.",

  "Penne Garlic and Oil":
    "Confirm the penne is egg-free and no cheese is added before treating it as vegan.",

  "Penne Marinara (no cheese, egg-free pasta)":
    "Egg-free pasta and no cheese are requests; the restaurant has not confirmed them.",

  "Pomodori":
    "This is the tomato-onion salad, not the separate appetizer containing buffalo mozzarella.",

  "Mista (plain, no dressing)":
    "This is a no-dressing modification. Confirm preparation with staff."
};

  // JACKSON HOLE: BURGER INGREDIENT PHOTO FIX
  // Keep actual ingredients clickable.
  // Move variable toppings into the meal note.

  gsAuditedIngredients["Jackson Hole Diner"]["7oz Burger"] = [
    "7 oz burger patty (standard beef version)",
    "Burger bun (typically wheat)"
  ];

  gsAuditedNotes["7oz Burger"] =
    "Toppings and sauces vary by order. Ask restaurant staff " +
    "which toppings are included and confirm their ingredients " +
    "and allergens.";

  Object.assign(gsIngredientPhotoMap, {
    "7 oz burger patty":
      "https://commons.wikimedia.org/wiki/Special:FilePath/Hamburger_patty.jpg?width=260",

    "burger bun":
      "https://commons.wikimedia.org/wiki/Special:FilePath/Fresh_burger_buns_%286211726607%29.jpg?width=260"
  });

for (const { restaurant } of gsNewRestaurantRows) {
  const entries = gsAuditedIngredients[restaurant.name] || {};

  for (const meal of restaurant.meals) {
    if (!entries[meal.name]) continue;

    meal.ingredients = entries[meal.name].map(
      name => ({ name })
    );

    meal.gsAuditSource =
      gsAuditedSources[restaurant.name];

    meal.gsAuditNote =
      gsAuditedNotes[meal.name] ||
      "Only menu-listed ingredients are shown. Recipe details and cross-contact have not been verified.";

    meal.gsReviewedMenu = true;
  }

  // Cooking fat is unknown. Do not certify vegan.
  if (restaurant.name === "Órale Mexican Kitchen") {
    const sprouts = restaurant.meals.find(
      meal => meal.name.startsWith("Brussels Sprouts")
    );

    if (sprouts) sprouts.vegan = false;
  }
}


 // FINAL FIVE-RESTAURANT MENU BALANCE
 // Ingredient-screened demo matches only.
 // Allergy safety is NOT verified.
 // Do not change the compatibility formula.

 const gsMenuReplacements = [
  ["Il Pazzesco", "Polipo alla Griglia", {
    name: "Indivia con Noce e Formaggio Blu",
    ingredients: [
      { name: "Endive" },
      { name: "Walnuts (tree nuts)" },
      { name: "Blue cheese (milk)" }
    ],
    gsAuditNote:
      "Contains walnuts and dairy. Listed gluten-free, but cross-contact is unverified."
  }],

  ["Jackson Hole Diner",
   "Garden Salad (no croutons or dressing)", {
    name: "Grilled Skirt Steak & Eggs (no sides)",
    ingredients: [
      { name: "Skirt steak" },
      { name: "Two eggs" },
      { name: "Cooking fat and seasonings (unverified)" },
      { name: "Request no home fries or toast" }
    ],
    gsAuditNote:
      "The regular dish includes home fries and toast. Confirm the requested modification and preparation."
  }],

  ["Junior's Restaurant & Bakery",
   "Garden Salad (plain, no dressing)", {
    name: "Cobb Salad (no dressing)",
    ingredients: [
      { name: "Grilled chicken breast" },
      { name: "Red peppers" },
      { name: "Roasted corn" },
      { name: "Avocado" },
      { name: "Bacon" },
      { name: "Egg" },
      { name: "Blue cheese (milk)" },
      { name: "Tomato" }
    ],
    gsAuditNote:
      "No dressing is a modification. Recipe and allergen cross-contact remain unverified."
  }],

  ["Órale Mexican Kitchen",
   "Mestiza Ranchera Enchiladas", {
    name: "Carnitas Tacos (request corn tortillas)",
    ingredients: [
      { name: "Braised pork belly" },
      { name: "Marinated red onions" },
      { name: "Salsa verde" },
      { name: "Cilantro" },
      { name: "Corn tortillas (request and confirm)" }
    ],
    gsAuditNote:
      "Ask for corn tortillas. Confirm sauce ingredients and cross-contact."
  }],

  ["Denino's Pizzeria & Tavern",
   "House Salad (no dressing)", {
    name: "Spinach Salad",
    ingredients: [
      { name: "Spinach" },
      { name: "Goat cheese (milk)" },
      { name: "Apples" },
      { name: "Walnuts (tree nuts)" },
      { name: "Raspberry vinaigrette (recipe unverified)" }
    ],
    gsAuditNote:
      "Contains walnuts and goat cheese. Dressing ingredients and cross-contact are unverified."
  }]
];

for (const [restaurantName, removeName, newMeal] of gsMenuReplacements) {
  const restaurant = gsNewRestaurantRows.find(
    row => row.restaurant.name === restaurantName
  )?.restaurant;

  const index = restaurant?.meals.findIndex(
    meal => meal.name === removeName
  ) ?? -1;

  if (index < 0) {
    console.warn("Missing menu swap:", restaurantName, removeName);
    continue;
  }

  restaurant.meals[index] = {
    ...newMeal,
    gsReviewedMenu: true,
    gsAuditSource: restaurantName === "Jackson Hole Diner"
      ? "https://www.chownow.com/order/10347/locations/18776"
      : gsAuditedSources[restaurantName]
  };
}

// Order: vegan, potential nut match, gluten-free, seafood-free
const gsBalancedMealFlags = {
  "Il Pazzesco": {
    "Caprese Pizza": [false, true, false, true],
    "Indivia con Noce e Formaggio Blu": [false, false, true, true],
    "Pomodori": [true, true, true, true],
    "Mista (plain, no dressing)": [true, true, true, true],
    "Penne Arrabbiata (no cheese, egg-free pasta)": [true, true, false, true]
  },

  "Jackson Hole Diner": {
    "7oz Burger": [false, true, false, true],
    "French Fries": [false, false, false, false],
    "Milkshake": [false, false, false, true],
    "Season Fruit Salad": [true, true, true, true],
    "Grilled Skirt Steak & Eggs (no sides)": [false, true, true, true]
  },

  "Junior's Restaurant & Bakery": {
    "Original New York Cheesecake": [false, false, false, true],
    "Matzoh Ball Soup": [false, false, false, false],
    "Reuben Sandwich": [false, false, false, true],
    "Cobb Salad (no dressing)": [false, true, true, true],
    "Fresh Cut Fruit Cup": [true, true, true, true]
  },

  "Órale Mexican Kitchen": {
    "Guacamole Casa": [true, true, true, true],
    "Vegetariano Tacos": [true, false, false, true],
    "Brisket Nachos": [false, false, false, true],
    "Carnitas Tacos (request corn tortillas)": [false, false, true, true],
    "Brussels Sprouts (request no butter)": [false, false, true, true]
  },

  "Denino's Pizzeria & Tavern": {
    "Pepperoni Cheese Pie": [false, true, false, true],
    "Penne Garlic and Oil": [false, true, false, true],
    '12" Gluten Free Pie': [false, false, true, true],
    "Spinach Salad": [false, false, true, true],
    "Penne Marinara (no cheese, egg-free pasta)": [false, false, false, true]
  }
};

for (const { restaurant } of gsNewRestaurantRows) {
  const flags = gsBalancedMealFlags[restaurant.name];
  if (!flags) continue;

  for (const meal of restaurant.meals) {
    const values = flags[meal.name];

    if (!values) {
      console.warn("Missing dietary flags:", restaurant.name, meal.name);
      continue;
    }

    [
      meal.vegan,
      meal.nutSafe,
      meal.glutenFree,
      meal.seafoodSafe
    ] = values;

    meal.gsIngredientScreeningDemo = true;
  }
}


// Identify 3D demo dishes not confirmed on actual menus.
const gsPrototypeOnlyDishes = new Set([
  "P.S. Kitchen|Salmon & Brussels Sprouts",
  "Ramen DANBO|Vegan Assam Fish Head",
  "Ramen DANBO|Vegan Hainanese Chicken Rice"
]);

// VIEW DETAILS: INGREDIENT AND PROFILE INFORMATION

const gsAuditDetails = document.createElement("section");
gsAuditDetails.className = "gs-audit-details";
gsMealSummary.after(gsAuditDetails);

const gsAuditStyle = document.createElement("style");
gsAuditStyle.textContent = `
  #screen-dish .gs-audit-details {
    font-size: 12px;
    line-height: 1.5;
    margin: 5px 0 15px;
    color: #544654;
  }
  #screen-dish .gs-audit-details p {
    margin: 5px 0;
  }
  #screen-dish .gs-audit-details a {
    color: #591536;
    text-decoration: underline;
  }
`;
document.head.appendChild(gsAuditStyle);

const gsPreviousSummary = gsUpdateMealSummary;


gsUpdateMealSummary = function () {
  if (gsCurrentMeal?.gsReviewedMenu) {
    gsMealSummary.textContent = "";
    gsMealSummary.hidden = true;
  } else {
    gsMealSummary.hidden = false;
    gsPreviousSummary();
  }
};


  // Allergy warning directly under Ingredients.
  // Create it once so it cannot duplicate.

  const gsAllergyReminder = document.createElement("p");

  gsAllergyReminder.className = "gs-allergy-reminder";

  
gsAllergyReminder.textContent = "";
gsAllergyReminder.hidden = true;

  Object.assign(gsAllergyReminder.style, {
    margin: "6px 0 16px",
    fontSize: "13px",
    lineHeight: "1.5",
    color: "#591536"
  });

  gsMealSummary.before(gsAllergyReminder);

const gsPreviousDetails = gsOpenMealDetail;

gsOpenMealDetail = function (meal) {
  gsPreviousDetails(meal);
  if (!meal) return;

  gsAuditDetails.replaceChildren();

  const restaurant = restaurants[state.restaurant];

  if (meal.gsReviewedMenu) {
    // Display audited ingredients instead of generic fallback.
    ingredientButtons.replaceChildren();

    meal.ingredients.forEach(item => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ingredient-button";
      button.textContent = item.name;
      button.setAttribute("aria-pressed", "false");
      ingredientButtons.appendChild(button);
    });

    const first = ingredientButtons.querySelector(
      "button.ingredient-button"
    );

    if (first) gsShowIngredientInformation(first);
  }

  gsUpdateMealSummary();

  
  // Show notes only when essential for this meal.
  const isPrototype = gsPrototypeOnlyDishes.has(
    restaurant.name + "|" + meal.name
  );

  const isVariableBurger =
    restaurant.name === "Jackson Hole Diner" &&
    meal.name === "7oz Burger";

  if (isPrototype || isVariableBurger) {
    const detailNote = document.createElement("p");

    detailNote.textContent = isPrototype
      ? "This 3D sample dish is not confirmed on the restaurant's current menu."
      : meal.gsAuditNote;

    gsAuditDetails.appendChild(detailNote);
  }


  
  // Hide the profile match assessment from meal cards.
  // Preserve any special meal notes.
  gsAuditDetails.hidden =
    gsAuditDetails.childElementCount === 0;

  
};


async function gsAddFiveRestaurants() {
  const pending = [];

  for (const { address, restaurant } of gsNewRestaurantRows) {
    if (restaurants.some(item => item.name === restaurant.name)) {
      continue;
    }

    restaurant.meals.forEach(meal => {
      
     
      const gsModelFiles = {
       "Il Pazzesco": {
  "Caprese Pizza": "pizza-textured.glb",
  "Indivia con Noce e Formaggio Blu": "blue_cheese.glb",
  "Pomodori": "salad_plate_for_restaurent_ar.glb",
  "Mista (plain, no dressing)": "lettuce.glb",
  "Penne Arrabbiata (no cheese, egg-free pasta)": "pasta_bowl_-_polycam.glb"
},
        
"Jackson Hole Diner": {
  "7oz Burger": "back_yard_burgers_-_classic_burger.glb",
  "French Fries": "french_fries_for_free.glb",
  "Milkshake": "milkshake.glb",
  "Season Fruit Salad": "bowl_with_fruit_salad.glb",
  "Grilled Skirt Steak & Eggs (no sides)": "pork_steak_and_fried_egg_optimized.glb"
},

       
"Junior's Restaurant & Bakery": {
  "Original New York Cheesecake": "juniors-original-new-york-cheesecake.glb",
  "Matzoh Ball Soup": "juniors-matzoh-ball-soup.glb",
  "Reuben Sandwich": "juniors-reuben-sandwich.glb",
  "Cobb Salad (no dressing)": "salad_plate_for_restaurent_ar.glb",
  "Fresh Cut Fruit Cup": "bowl_with_fruit_salad.glb"
},

       
"Órale Mexican Kitchen": {
  "Guacamole Casa": "guacamole_scaniverse_optimized.glb",
  "Vegetariano Tacos": "tacos_optimized.glb",
  "Brisket Nachos": "nachos_optimized.glb",
  "Carnitas Tacos (request corn tortillas)": "mexican_food_taco_love_optimized.glb",
  "Brussels Sprouts (request no butter)": "orale-brussels-sprouts.glb"
},

       
"Denino's Pizzeria & Tavern": {
  "Pepperoni Cheese Pie": "pizza%20%281%29.glb",
  "Penne Garlic and Oil": "deninos_penne_garlic_oil_optimized.glb",
  "12\" Gluten Free Pie": "deninos_gluten_free_pie_optimized.glb",
  "Spinach Salad": "deninos_spinach_salad_optimized.glb",
  "Penne Marinara (no cheese, egg-free pasta)": "pasta_bowl_-_polycam.glb"
}

      };

      const modelFile =
        gsModelFiles[restaurant.name]?.[meal.name];

      meal.model = modelFile ? BASE + modelFile : null;



      meal.ingredients ??= [
        { name: "Full ingredients not verified" }
      ];

      for (const flag of [
        "vegan", "nutSafe", "glutenFree", "seafoodSafe"
      ]) {
        meal[flag] ??= false;
      }
    });

    const index = restaurants.length;
    restaurants.push(restaurant);
    analyzerRestaurantLocations.push(null);

    pending.push({ index, address });
  }

  if (state.screen === "analyzer") {
    renderAnalyzerRecommendations();
  }

  // Use the existing Photon geocoder for Search Area coordinates.
  for (const { index, address } of pending) {
    try {
      const url = new URL("https://photon.komoot.io/api/");
      url.searchParams.set("q", address);
      url.searchParams.set("limit", "1");

      const response = await fetch(url);
      if (!response.ok) continue;

      const feature = (await response.json()).features?.[0];
      const [lon, lat] = feature?.geometry?.coordinates || [];

      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        analyzerRestaurantLocations[index] = { lat, lon };
      }
    } catch (error) {
      console.warn(
        "Restaurant location unavailable:",
        address,
        error
      );
    }
  }

  if (state.screen === "analyzer") {
    renderAnalyzerRecommendations();
  }
}

 
  // ==========================================
  // GRUB SCRUB: COMPLETE INGREDIENT PHOTO BACKFILL
  // Representative ingredient photos, not restaurant recipes.
  // ==========================================

  const gsMissingIngredientPhotoFiles = {
    // IL PAZZESCO
    "endive": "Endive leafs.jpg",

    // JACKSON HOLE DINER
    "7 oz burger patty": "Hamburger patty.jpg",
    "burger bun": "Fresh burger buns (6211726607).jpg",
    "frying oil": "2022-05-30 21 06 43 A bottle of Wesson vegetable oil in the Mountainville section of Ewing Township, Mercer County, New Jersey.jpg",
    "seasoning": "Mixed Spices.jpg",
    "seasonal fresh fruit": "Fruit salad closeup.jpg",
    "skirt steak": "Skirt steak grilled arrachera style.jpg",
    "two eggs": "Eggs 1.jpg",
    "cooking fat and seasonings": "Mixed Spices.jpg",

    // JUNIOR'S
    "cream": "Whipping Cream.jpg",
    "sponge cake base": "Sponge cake.jpg",
    "matzo meal": "Matzo.jpg",
    "soup broth": "Chicken broth soup.jpg",
    "sauerkraut": "Sauerkraut.jpg",
    "fresh cut fruit": "Fruit salad closeup.jpg",

    // ORALE MEXICAN KITCHEN
    "serrano": "Serrano pepper.jpg",
    "soy": "Soy sauce.jpg",
    "chipotle": "Chipotlestipicos.jpg",
    "rajas": "Chile en rajas.jpg",
    "tortillas": "Stack of corn and flour tortillas.jpg",
    "braised brisket tinga": "Brisket.jpg",
    "yellow habanero salsa": "Salsa de habanero.jpg",
    "crema": "Sour Cream.jpg",
    "braised pork belly": "BraisedPorkBelly.JPG",
    "salsa verde": "Salsa verde molcajete.jpg",
    "salt": "Allismicro Crystalized sea salt.jpeg",
    "pepper": "Ground black pepper.jpg",

    // DENINO'S
    "sautéed garlic": "Garlic.jpg",
    "gluten-free pizza crust": "Gluten lactose free margherita pizza by schär brand.jpg",
    "spinach": "Fresh Spinach leaves.jpg",
    "goat cheese": "Goat Cheese.jpg",
    "apples": "Apples fruit.jpg",
    "raspberry vinaigrette": "Vinaigrette.jpg",

    // OLDER RESTAURANT MEALS
    "shoyu-style broth": "Shoyu Ramen.jpg",
    "plant-based fish alternative": "Vegan fish and chips with mushy peas.jpg",
    "plant-based chicken alternative": "Vegan chicken and vegetables (6130176017).jpg",
    "shiitake truffle sauce": "Truffle sauce + chicken with colorful peppers \"pasta from the wheel\" - Kaaskop 2024-12-03.jpg",
    "lemon dressing": "Coleslaw with rocket (arugula) and lemon dressing.jpg",
    "beet falafel": "Falafel.jpg",
    "beet hummus": "Hummus with beetroot and paprika (Poznan).jpg",
    "vegan chicken": "Vegan chicken and vegetables (6130176017).jpg"
  };

  const gsPhotoBackfill = Object.fromEntries(
    Object.entries(gsMissingIngredientPhotoFiles).map(
      ([name, file]) => [name, gsCommonsPhoto(file)]
    )
  );

  Object.assign(gsIngredientPhotoMap, gsPhotoBackfill);

  // Match long ingredient names including parenthetical notes.
  const gsEarlierIngredientPhotoLookup = gsGuessIngredientPhoto;

  gsGuessIngredientPhoto = function(label) {
    const name = String(label || "")
      .toLowerCase()
      .replace(/\([^)]*\)/g, "")
      .replace(/\s+/g, " ")
      .trim();

    return gsPhotoBackfill[name] ||
      gsEarlierIngredientPhotoLookup(label);
  };

  // Update ingredient facts already stored in memory.
  for (const [name, photo] of Object.entries(gsPhotoBackfill)) {
    const normalized = gsNormalizeFoodKey(name);

    if (gsFoodFacts[normalized]) {
      gsFoodFacts[normalized].photo = photo;
    }
  }

  // "Request no home fries or toast" is an ordering instruction,
  // not an ingredient. The existing meal note already contains it.
  const gsNoSidesMeal = gsNewRestaurantRows
    .find(row =>
      row.restaurant.name === "Jackson Hole Diner"
    )
    ?.restaurant.meals.find(meal =>
      meal.name === "Grilled Skirt Steak & Eggs (no sides)"
    );

  if (gsNoSidesMeal) {
    gsNoSidesMeal.ingredients =
      gsNoSidesMeal.ingredients.filter(
        item =>
          item.name !== "Request no home fries or toast"
      );
  }


  // ==========================================
  // CLEAN VISIBLE MEAL AND INGREDIENT NAMES
  // Hide parentheses without changing lookup data.
  // ==========================================

  function gsHideLabelParentheses(element, throughIndex = Infinity) {
    if (
      !element ||
      element.querySelector("[data-gs-hidden-label-note]")
    ) return;

    const original = element.textContent;
    const expression = /\s*\([^)]*\)/g;
    const fragment = document.createDocumentFragment();

    let last = 0;
    let found = false;
    let match;

    while (
      (match = expression.exec(original)) &&
      match.index < throughIndex
    ) {
      fragment.appendChild(
        document.createTextNode(
          original.slice(last, match.index)
        )
      );

      const hidden = document.createElement("span");
      hidden.dataset.gsHiddenLabelNote = "true";
      hidden.hidden = true;
      hidden.style.display = "none";
      hidden.textContent = match[0];

      fragment.appendChild(hidden);
      last = expression.lastIndex;
      found = true;
    }

    if (!found) return;

    fragment.appendChild(
      document.createTextNode(original.slice(last))
    );

    element.replaceChildren(fragment);
  }

  function gsCleanVisibleMealLabels() {
    document.querySelectorAll(
      ".meal-card .meal-name, #dishName, " +
      "#ingredientButtons .ingredient-button, " +
      "#gsFoodIngredientInfo .gs-food-name"
    ).forEach(element => {
      gsHideLabelParentheses(element);
    });

    // Also remove the repeated parenthetical name
    // from the ingredient description sentence.
    const name = gsInfoCard.querySelector(
      ".gs-food-name"
    )?.textContent || "";

    const description = gsInfoCard.querySelector(
      ".gs-food-description"
    );

    if (
      description &&
      name &&
      description.textContent.startsWith(name)
    ) {
      gsHideLabelParentheses(
        description,
        name.length
      );
    }
  }

  const gsLabelObserver = new MutationObserver(
    gsCleanVisibleMealLabels
  );

  for (const element of [
    menuGrid,
    dishName,
    ingredientButtons,
    gsInfoCard
  ]) {
    if (element) {
      gsLabelObserver.observe(element, {
        childList: true,
        subtree: true,
        characterData: true
      });
    }
  }

  gsCleanVisibleMealLabels();

  // MOBILE FIXES: CAMERA, TITLES, MATCH POPUP

  const gsDecMobileStyle = document.createElement("style");
  gsDecMobileStyle.id = "gs-dec-2026-mobile-fixes";

  gsDecMobileStyle.textContent = `
    @media (max-width: 767px) {
      #screen-menu-scanner .menu-scanner-page,
      #screen-menu-scanner .menu-camera-container,
      #screen-menu-scanner .menu-camera-frame {
        width: 100% !important;
        max-width: none !important;
        margin-left: 0 !important;
        margin-right: 0 !important;
        padding-left: 0 !important;
        padding-right: 0 !important;
        overflow: hidden !important;
      }

      #screen-menu-scanner #menuCameraVideo {
        display: block !important;
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        max-width: none !important;
        object-fit: cover !important;
        object-position: center !important;
        transform: none !important;
      }

      #screen-menu-scanner #menuARFlagLayer {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        transform: none !important;
      }

    
/* RESTAURANT TITLE: KEEP BETWEEN BACK AND HISTORY BUTTONS */

#screen-menu .restaurant-top-row {
  position: relative !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 100% !important;
  min-width: 0 !important;
  box-sizing: border-box !important;
}

#screen-menu .restaurant-top-row > #restaurantName {
  display: block !important;

  /* Reserve 70px on BOTH sides */
  flex: 0 1 calc(100% - 140px) !important;
  width: calc(100% - 140px) !important;
  max-width: calc(100% - 140px) !important;
  min-width: 0 !important;

  box-sizing: border-box !important;
  margin: 0 auto !important;
  padding: 0 !important;

  white-space: normal !important;
  overflow-wrap: break-word !important;
  word-break: normal !important;

  text-align: center !important;
  line-height: 1.15 !important;
}

    }

    #screen-result.gs-match-popup .result-card {
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      text-align: center !important;
    }

    #screen-result.gs-match-popup .result-icon,
    #screen-result.gs-match-popup #resultIcon,
    #screen-result.gs-match-popup .result-title,
    #screen-result.gs-match-popup #resultTitle,
    #screen-result.gs-match-popup .result-subtitle,
    #screen-result.gs-match-popup #resultSubtitle {
      align-self: center !important;
      text-align: center !important;
      margin-left: auto !important;
      margin-right: auto !important;
    }
  `;

  document.head.appendChild(gsDecMobileStyle);

  // Reduce long restaurant names to the available width.
  function gsFitRestaurantNameDec() {
    if (!mobile() || !restaurantName?.textContent.trim()) {
      return;
    }

    const title = restaurantName;

    title.style.removeProperty("font-size");
    title.style.removeProperty("white-space");

    const style = getComputedStyle(title);

    const available =
      title.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight);

    if (available <= 0) return;

    const ctx = document.createElement("canvas")
      .getContext("2d");

    if (!ctx) return;

    let size = Math.min(
      parseFloat(style.fontSize) || 28,
      34
    );

    while (size > 16) {
      ctx.font =
        `${style.fontWeight} ${size}px ${style.fontFamily}`;

      if (
        ctx.measureText(title.textContent.trim()).width
        <= available
      ) break;

      size -= 1;
    }

    title.style.setProperty(
      "font-size",
      `${size}px`,
      "important"
    );

    title.style.setProperty(
      "white-space",
      "normal",
      "important"
    );
  }

  new MutationObserver(
    () => requestAnimationFrame(gsFitRestaurantNameDec)
  ).observe(restaurantName, {
    childList: true,
    characterData: true,
    subtree: true
  });

  window.addEventListener(
    "resize",
    gsFitRestaurantNameDec
  );

  requestAnimationFrame(gsFitRestaurantNameDec);


  // INGREDIENT DESCRIPTION AND PHOTO CORRECTIONS

  const gsNewIngredientDescriptions = {
    "walnuts": "Walnuts are edible tree nuts with a rich, earthy flavour and a crunchy texture.",
    "blue cheese": "Blue cheese is a tangy dairy cheese with distinctive blue-green mould veins.",
    "miso": "Miso is a Japanese fermented seasoning paste, usually made from soybeans, salt and koji.",
    "miso paste": "Miso paste is a fermented soybean seasoning used to give soups and sauces a savoury, umami flavour.",
    "seaweed": "Seaweed is edible marine algae. Varieties such as wakame are commonly used in soups and salads.",
    "wakame": "Wakame is a tender edible brown seaweed, often served rehydrated in miso soup.",
    "capers": "Capers are pickled flower buds with a salty, tangy taste.",
    "peanut butter": "Peanut butter is a spread made from ground peanuts, which are legumes and a common food allergen.",
    "skirt steak": "Skirt steak is a thin cut of beef from the diaphragm muscles, known for its strong beef flavour.",
    "burger bun": "A burger bun is a soft bread roll, usually made from wheat flour, that holds a burger patty and toppings.",
    "7oz burger patty": "A burger patty is a portion of ground protein, commonly beef, shaped and cooked on a grill or griddle.",
    "two eggs": "Eggs are protein-rich foods, usually from chickens, that may be fried, boiled or scrambled.",
    "cooking fat and seasonings": "Cooking fat is oil or another fat used to prepare food. Seasonings include salt, herbs and spices.",
    "frying oil": "Frying oil is a cooking fat, usually derived from plants, heated to cook food.",
    "seasoning": "Seasoning is a mixture of salt, herbs, spices or other ingredients used to flavour food.",
    "salt": "Salt is a mineral seasoning made primarily of sodium chloride.",
    "pepper": "Black pepper is a pungent spice made from dried peppercorns.",
    "olive oil": "Olive oil is a plant oil pressed from olives, commonly used in cooking and dressings.",
    "extra virgin olive oil": "Extra virgin olive oil is minimally processed olive oil with a fruity flavour.",
    "fresh cut fruit": "Fresh-cut fruit is uncooked fruit sliced into pieces; the varieties may vary by season.",
    "seasonal fresh fruit": "Seasonal fruit is fresh fruit selected according to what is available at that time of year.",
    "strawberries": "Strawberries are soft red fruits with a sweet-tart flavour.",
    "blueberries": "Blueberries are small blue berries with a mildly sweet flavour.",
    "banana": "A banana is a soft tropical fruit with sweet, pale flesh.",
    "bananas": "Bananas are soft tropical fruits commonly eaten fresh or blended into drinks.",
    "apples": "Apples are crisp fruits with sweet or tart flesh.",
    "cream": "Cream is the higher-fat portion of milk, used in sauces, desserts and drinks.",
    "heavy cream": "Heavy cream is a high-fat dairy cream that adds richness to food.",
    "cream cheese": "Cream cheese is a soft, spreadable fresh dairy cheese.",
    "caramel sauce": "Caramel sauce is a sweet topping made from heated sugar, sometimes mixed with cream or butter.",
    "vanilla ice cream": "Vanilla ice cream is a frozen dessert traditionally made with milk, cream, sugar and vanilla.",
    "sugar": "Sugar is a sweet-tasting carbohydrate used to sweeten food.",
    "matzo meal": "Matzo meal is finely crushed unleavened matzo, commonly made from wheat.",
    "sponge cake": "Sponge cake is a light, airy cake traditionally made with whipped eggs, flour and sugar.",
    "soup broth": "Broth is a savoury liquid made by simmering vegetables, meat or other ingredients.",
    "sauerkraut": "Sauerkraut is finely shredded cabbage fermented in salt, giving it a sour flavour.",
    "corned beef": "Corned beef is beef preserved in a seasoned salt brine.",
    "rye bread": "Rye bread is bread made from rye flour, sometimes combined with wheat flour.",
    "swiss cheese": "Swiss cheese is a firm dairy cheese with a mild, nutty flavour.",
    "cheddar": "Cheddar is a firm dairy cheese ranging from mild to sharp in flavour.",
    "goat cheese": "Goat cheese is cheese made from goat's milk, often soft and tangy.",
    "mozzarella di bufala": "Mozzarella di bufala is a soft fresh cheese made from water-buffalo milk.",
    "cheese": "Cheese is a dairy food made from coagulated milk proteins.",
    "endive": "Endive is a leafy vegetable with crisp leaves and a pleasantly bitter flavour.",
    "spinach": "Spinach is a dark-green leafy vegetable eaten raw or cooked.",
    "mixed greens": "Mixed greens are a combination of edible salad leaves.",
    "mixed lettuces": "Mixed lettuces are several varieties of lettuce combined for different textures.",
    "mixed mesclun greens": "Mesclun is a mixture of young tender salad greens.",
    "assortment of lettuces": "An assortment of lettuces combines different lettuce varieties.",
    "romaine": "Romaine is a crisp lettuce with long leaves and a slightly bitter flavour.",
    "garden vegetables": "Garden vegetables are an assortment of cultivated vegetables; the varieties can change.",
    "tomato": "A tomato is a juicy fruit used fresh or cooked in savoury dishes.",
    "tomatoes": "Tomatoes are juicy fruits with a sweet-tart flavour, often used in salads and sauces.",
    "grape tomatoes": "Grape tomatoes are small oval tomatoes with a sweet flavour.",
    "cucumbers": "Cucumbers are crisp, water-rich vegetables with a mild flavour.",
    "carrots": "Carrots are crunchy, often orange root vegetables with a sweet flavour.",
    "peas": "Peas are small edible seeds from pea pods.",
    "potatoes": "Potatoes are starchy tubers commonly boiled, roasted, mashed or fried.",
    "brussels sprouts": "Brussels sprouts are small leafy buds related to cabbage.",
    "steamed broccoli": "Steamed broccoli is broccoli gently cooked using steam.",
    "red cabbage": "Red cabbage is a purple-leaved vegetable with a crisp texture.",
    "radish": "Radishes are crunchy root vegetables with a peppery flavour.",
    "onion": "An onion is a bulb vegetable with a sharp raw flavour that softens when cooked.",
    "onions": "Onions are aromatic bulb vegetables used to flavour savoury dishes.",
    "red onions": "Red onions are purple-skinned onion bulbs with a slightly sweet, sharp flavour.",
    "shallots": "Shallots are small aromatic bulbs related to onions and garlic.",
    "garlic": "Garlic is a pungent bulb used to flavour savoury food.",
    "sautéed garlic": "Sautéed garlic is garlic gently cooked in oil or fat to soften its flavour.",
    "basil": "Basil is a fragrant green culinary herb, especially common in Italian cooking.",
    "fresh basil": "Fresh basil is an aromatic herb with sweet, slightly peppery leaves.",
    "parsley": "Parsley is a leafy herb with a fresh, grassy flavour.",
    "cilantro": "Cilantro is the fresh leafy part of the coriander plant.",
    "serrano": "Serrano is a small, spicy chilli pepper used in Mexican cooking.",
    "chipotle": "Chipotle is a smoke-dried ripe jalapeño pepper with a smoky, spicy flavour.",
    "rajas": "Rajas are strips of roasted or cooked chilli peppers, often poblano peppers.",
    "green peppers": "Green peppers are crisp, mildly flavoured unripe bell peppers.",
    "hot peppers": "Hot peppers are spicy chilli varieties containing capsaicin.",
    "yellow habanero salsa": "Habanero salsa is a spicy sauce flavoured with habanero chilli peppers.",
    "salsa verde": "Salsa verde is a green sauce often made with tomatillos, chilli peppers and herbs.",
    "salsa mestiza ranchera": "Ranchera-style salsa is a savoury sauce commonly made with tomato and chilli.",
    "pico de gallo": "Pico de gallo is a fresh chopped salsa made with ingredients such as tomato, onion and cilantro.",
    "crema": "Crema is a thick, tangy dairy cream used as a topping.",
    "vegan crema": "Vegan crema is a plant-based creamy topping that may use nuts, seeds or tofu.",
    "braised brisket": "Brisket is beef from the chest that becomes tender when slowly braised.",
    "slow-braised brisket tinga": "Tinga is a shredded filling cooked in a seasoned sauce; this version uses beef brisket.",
    "braised pork belly": "Pork belly is a fatty cut from a pig's underside, slowly cooked until tender.",
    "bacon": "Bacon is cured pork that is commonly cooked into crisp strips.",
    "pepperoni": "Pepperoni is a seasoned, cured sausage, typically made from pork and beef, sliced thinly and used as a pizza topping.",
    "chicken": "Chicken is poultry meat used in many grilled, roasted and fried dishes.",
    "grilled chicken breast": "Chicken breast is lean poultry meat from the chest, cooked on a grill.",
    "octopus": "Octopus is a marine mollusc with eight arms, eaten in seafood dishes.",
    "calamari": "Calamari is squid, a marine mollusc commonly grilled or fried.",
    "fried calamari": "Fried calamari is squid coated in flour or batter and cooked in oil.",
    "escargots": "Escargots are edible land snails traditionally prepared as a savoury dish.",
    "seitan": "Seitan is a chewy plant-based protein food made primarily from wheat gluten.",
    "soy and garlic seitan": "Soy-and-garlic seitan is wheat-gluten protein seasoned with soy and garlic.",
    "soy": "Soy refers to soybeans or soybean-based foods such as tofu and soy sauce.",
    "black beans": "Black beans are dark-skinned legumes with a creamy texture.",
    "marinara tomato sauce": "Marinara is a tomato-based Italian sauce seasoned with herbs and garlic.",
    "tomato sauce": "Tomato sauce is a cooked sauce made from tomatoes and seasonings.",
    "rosé sauce": "Rosé sauce is a pink pasta sauce often made from tomatoes and cream.",
    "raspberry vinaigrette": "Raspberry vinaigrette is a sweet-tart salad dressing flavoured with raspberries.",
    "penne pasta": "Penne is a short, tube-shaped pasta traditionally made from wheat semolina.",
    "gluten-free pizza crust": "Gluten-free pizza crust is pizza dough made with alternative flours instead of wheat, barley or rye.",
    "pizza dough": "Pizza dough is a leavened dough usually made from flour, water, yeast and salt.",
    "nacho chips": "Nacho chips are crisp tortilla pieces, often corn-based.",
    "tortillas": "Tortillas are thin flatbreads made from corn masa or wheat flour.",
    "corn tortillas": "Corn tortillas are thin flatbreads made from corn masa.",
    "herb croutons": "Croutons are small pieces of toasted bread seasoned with herbs.",
    "hero roll": "A hero roll is a long, sturdy sandwich bread roll.",
    "white wine": "White wine is an alcoholic beverage made by fermenting grape juice.",
    "additional ingredients not shown": "The menu does not identify these additional components, so their composition cannot be determined.",
    "toppings vary by order": "Toppings are foods added on top of a dish. The selection depends on the order."
  };

  // Verified photographs, replacing the incorrect images.
  const gsCorrectIngredientPhotos = {
    miso: gsCommonsPhoto("Miso 001.jpg"),
    "miso paste": gsCommonsPhoto("Miso 001.jpg"),
    seaweed: gsCommonsPhoto("Dried wakame.jpg"),
    wakame: gsCommonsPhoto("Dried wakame.jpg"),
    pepperoni: gsCommonsPhoto("Lamb pepperoni cropped.jpg")
  };

  Object.assign(
    gsIngredientPhotoMap,
    gsCorrectIngredientPhotos
  );

  // Preserve existing facts, tags and allergen cautions.
  const gsPreviousIngredientInfo =
    gsShowIngredientInformation;

  gsShowIngredientInformation = function(button) {
    if (!button) return;

    const label = button.textContent.trim();

    const clean = label.toLowerCase()
      .replace(/\s*\([^)]*\)/g, "")
      .trim();

    const key = gsNormalizeFoodKey(label);

    gsEnsureFoodFactForLabel(label);

    const fact = gsFoodFacts[key];

    const description =
      gsNewIngredientDescriptions[clean] ||
      gsNewIngredientDescriptions[key];

    if (description) {
      fact.description = description;
    } else if (
      !fact.description ||
      /is listed as an ingredient|is a prepared component/i
        .test(fact.description)
    ) {
      // Unknown restaurant-specific mixtures should not
      // receive invented ingredient descriptions.
      fact.description =
        "The exact composition of this menu item is not specified. " +
        "Ask the restaurant for its ingredients and preparation.";
    }

    if (gsCorrectIngredientPhotos[clean]) {
      fact.photo = gsCorrectIngredientPhotos[clean];
    }

    gsPreviousIngredientInfo(button);
  };


  // Add the five new restaurants immediately.
  renderUsers();

  gsAddFiveRestaurants().catch(error => {
    console.warn("Five new restaurants:", error);
  });

  // Keep existing Supabase and Bronx restaurant loading.
  loadAdditionalRestaurants()
    .catch(error => {
      console.warn("Additional restaurant loading:", error);
    })
    .finally(() => {
      addBronxRestaurant();
    });


});



