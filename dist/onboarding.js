
/**
 * GRUB SCRUB - FOOD PROFILE ONBOARDING AND EDITING
 * Four-step onboarding + Manage Food Profiles
 * Existing scanner functionality remains unchanged.
 */

(function () {
  "use strict";

  const STORAGE_KEY = "grub-scrub-created-profiles-v1";

  // Custom profiles and edits reset on every refresh.
  // Jamie, Gus, and Brad are permanent defaults in script.js.
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn("Could not reset demo profiles:", error);
  }

  const ALLERGIES = [
    "Peanuts", "Tree nuts", "Shellfish", "Fish",
    "Milk", "Eggs", "Soy", "Wheat",
    "Sesame", "Apples", "Bananas", "Corn",
    "Dragonfruit"
  ];

  const INTOLERANCES = [
    "Gluten", "Lactose", "Fructose"
  ];

  const DIETS = [
    "Vegan", "Vegetarian", "Pescatarian",
    "Halal", "Kosher"
  ];

  let step = 0;
  let editingIndex = null;
  let editingSession = false;
  let editingSection = false;
  let profile = emptyProfile();

  function emptyProfile() {
    return {
      id: "",
      name: "",
      image: "",
      allergies: [],
      intolerances: [],
      diets: [],
      minMeals: 3,
      dislikes: ""
    };
  }

  function readProfiles() {
    try {
      const value = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "[]"
      );
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  function saveProfiles(items) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(items)
      );
      return true;
    } catch (error) {
      console.error("Could not save food profile:", error);
      return false;
    }
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));
  }

  function labelList(items) {
    return items.length
      ? items.map(escapeHTML).join(", ")
      : "None";
  }

  function optionsMarkup(items, selected, group) {
    return items.map(value => `
      <label class="gs-ob-choice">
        <input
          type="checkbox"
          data-group="${group}"
          value="${escapeHTML(value)}"
          ${selected.includes(value) ? "checked" : ""}
        >
        <span>${escapeHTML(value)}</span>
      </label>
    `).join("");
  }

  function generateAvatar() {
    return `
      <img
        src="./grub-scrub-default-profile.png"
        alt="Default profile picture"
      >
    `;
  }

  function photoMarkup() {
    return profile.image
      ? `<img src="${profile.image}" alt="Profile picture">`
      : generateAvatar();
  }

  // Converts onboarding data into the format used by script.js.
  function appProfile(source) {
    const filters = new Set();
    const restrictions = [];
    let requiresVerification = false;

    function add(value, filter) {
      restrictions.push(value);
      if (filter) {
        filters.add(filter);
      } else {
        requiresVerification = true;
      }
    }

    for (const allergy of source.allergies) {
      if (
        allergy === "Peanuts" ||
        allergy === "Tree nuts"
      ) {
        add(allergy + " Allergy", "nutSafe");
      } else if (
        allergy === "Fish" ||
        allergy === "Shellfish"
      ) {
        add(allergy + " Allergy", "seafoodSafe");
      } else if (allergy === "Wheat") {
        add("Wheat Allergy", "glutenFree");
      } else {
        add(allergy + " Allergy", null);
      }
    }

    for (const intolerance of source.intolerances) {
      if (intolerance === "Gluten") {
        add("Gluten Intolerance", "glutenFree");
      } else {
        add(intolerance + " Intolerance", null);
      }
    }

    for (const diet of source.diets) {
      if (diet === "Vegan") {
        add(diet, "vegan");
      } else if (diet === "Vegetarian") {
        add(diet, "vegan");
      } else {
        add(diet, null);
      }
    }

    if (source.dislikes.trim()) {
      restrictions.push(
        "Dislikes: " + source.dislikes.trim()
      );
      requiresVerification = true;
    }

    // Preserve Gus's and Brad's existing broad restrictions.
    // Do not reclassify them as specific allergies.
    for (const value of source.legacyRestrictions || []) {
      if (!restrictions.includes(value)) {
        restrictions.push(value);
      }
    }

    for (const filter of source.legacyFilters || []) {
      filters.add(filter);
    }

    return {
      id: source.id,
      name: source.name,
      image: source.image ||
        "./grub-scrub-default-profile.png",
      restrictions: restrictions.length
        ? restrictions
        : ["No dietary restrictions"],
      filters: [...filters],
      minMeals: Number(source.minMeals) || 3,
      requiresVerification,
      selected: source.selected ?? true,
      custom: true
    };
  }

  window.GrubOnboarding = {
    getProfiles() {
      return readProfiles().map(appProfile);
    }
  };

  function root() {
    return document.getElementById("gsOnboarding");
  }

  function close() {
    root().hidden = true;
    document.body.classList.remove("gs-onboarding-open");
  }

  function open(source = null) {
    const saved = readProfiles();
    editingIndex = null;

    let existingProfile = null;

    if (Number.isInteger(source) && saved[source]) {
      editingIndex = source;
      existingProfile = saved[source];
    }

    if (
      source &&
      typeof source === "object" &&
      source.id
    ) {
      const index = saved.findIndex(
        item => item.id === source.id
      );

      if (index >= 0) {
        editingIndex = index;
        existingProfile = {
          ...saved[index],
          selected: source.selected ?? saved[index].selected
        };
      } else {
        existingProfile = source;
      }
    }

    profile = existingProfile
      ? {
          ...emptyProfile(),
          ...JSON.parse(JSON.stringify(existingProfile))
        }
      : emptyProfile();

    editingSession = !!existingProfile;
    editingSection = false;
    step = existingProfile ? 3 : 0;

    root().hidden = false;
    document.body.classList.add("gs-onboarding-open");
    render();
  }

  window.GrubOnboarding.open = open;

  function progressMarkup() {
    return `
      <div class="gs-ob-progress"
           aria-label="Step ${step + 1} of 4">
        ${[0, 1, 2, 3].map(index => `
          <span class="${index === step ? "current" : ""}">
          </span>
        `).join("")}
      </div>
    `;
  }

  function firstStep() {
    return `
      <div class="gs-ob-photo-section">
        <label class="gs-ob-photo-label" for="gsObImage">
          <span
            id="gsObPhotoPreview"
            class="gs-ob-photo-preview"
          >
            ${photoMarkup()}
          </span>
          <span>Add Profile Picture</span>
        </label>

        <input
          id="gsObImage"
          type="file"
          accept="image/*"
          hidden
        >
      </div>

      <label class="gs-ob-field-label" for="gsObName">
        Profile Name
      </label>

      <input
        id="gsObName"
        class="gs-ob-text-input"
        type="text"
        maxlength="40"
        autocomplete="name"
        placeholder="Name"
        value="${escapeHTML(profile.name)}"
      >
    `;
  }

  function secondStep() {
    return `
      <div class="gs-ob-scroll-content">
        <fieldset class="gs-ob-fieldset">
          <legend>Allergies</legend>
          <div class="gs-ob-choices">
            ${optionsMarkup(
              ALLERGIES,
              profile.allergies,
              "allergies"
            )}
          </div>
        </fieldset>

        <fieldset class="gs-ob-fieldset">
          <legend>Intolerances</legend>
          <div class="gs-ob-choices">
            ${optionsMarkup(
              INTOLERANCES,
              profile.intolerances,
              "intolerances"
            )}
          </div>
        </fieldset>

        <fieldset class="gs-ob-fieldset">
          <legend>Lifestyle Diet</legend>
          <div class="gs-ob-choices">
            ${optionsMarkup(
              DIETS,
              profile.diets,
              "diets"
            )}
          </div>
        </fieldset>

        <p class="gs-ob-note">
          Dietary details will be checked against
          available restaurant information. Unknown
          ingredients and cross-contact require confirmation.
        </p>
      </div>
    `;
  }

  function thirdStep() {
    return `
      <label
        class="gs-ob-question"
        for="gsObMinMeals"
      >
        How Many Meal Matches Minimum to be Compatible?
      </label>

      <select
        id="gsObMinMeals"
        class="gs-ob-select"
      >
        ${Array.from(
          { length: 5 },
          (_, index) => index + 1
        ).map(number => `
          <option
            value="${number}"
            ${number === Number(profile.minMeals)
              ? "selected" : ""}
          >
            ${number} compatible
            ${number === 1 ? "dish" : "dishes"}
          </option>
        `).join("")}
      </select>

      <label
        class="gs-ob-question gs-ob-dislikes"
        for="gsObDislikes"
      >
        Any Foods You Dislike?
      </label>

      <textarea
        id="gsObDislikes"
        class="gs-ob-textarea"
        rows="5"
        placeholder="Enter any specific meals or ingredients..."
      >${escapeHTML(profile.dislikes)}</textarea>

      <p class="gs-ob-note">
        Disliked foods will be recorded in your profile.
        They require menu verification before a dish
        can be marked compatible.
      </p>
    `;
  }

  function reviewRow(title, value, target) {
    return `
      <div class="gs-ob-review-row">
        <div>
          <strong>${title}</strong>
          <div class="gs-ob-review-value">
            ${value}
          </div>
        </div>

        <button
          type="button"
          class="gs-ob-edit"
          data-edit="${target}"
          aria-label="Edit ${title}"
        >
          edit
        </button>
      </div>
    `;
  }

  function fourthStep() {
    return `
      <div class="gs-ob-review">
        <h3>Final Results</h3>

        <div class="gs-ob-summary-name">
          ${photoMarkup()}

          <strong>${escapeHTML(profile.name)}</strong>

          <button
            type="button"
            class="gs-ob-edit"
            data-edit="0"
            aria-label="Edit profile name and photo"
          >
            edit
          </button>
        </div>

        ${profile.legacyRestrictions?.length ? `
          <div class="gs-ob-review-row">
            <div>
              <strong>Existing Dietary Restrictions</strong>
              <div class="gs-ob-review-value">
                ${labelList(profile.legacyRestrictions)}
              </div>
            </div>
          </div>
        ` : ""}

        ${reviewRow(
          "Allergies",
          labelList(profile.allergies),
          1
        )}

        ${reviewRow(
          "Intolerances",
          labelList(profile.intolerances),
          1
        )}

        ${reviewRow(
          "Lifestyle Diet",
          labelList(profile.diets),
          1
        )}

        ${reviewRow(
          "Compatible Dishes",
          escapeHTML(profile.minMeals),
          2
        )}

        ${reviewRow(
          "Foods you dislike",
          profile.dislikes.trim()
            ? escapeHTML(profile.dislikes)
            : "None",
          2
        )}
      </div>
    `;
  }

  function screenContent() {
    switch (step) {
      case 0:
        return firstStep();
      case 1:
        return secondStep();
      case 2:
        return thirdStep();
      default:
        return fourthStep();
    }
  }

  function render() {
    root().innerHTML = `
      <div
        class="gs-ob-screen"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gsObHeading"
      >
        <div class="gs-ob-top">
          <button
            type="button"
            class="gs-ob-close${editingSession
              ? " gs-editor-back"
              : ""}"
            id="gsObClose"
            aria-label="${editingSession
              ? "Back to profiles"
              : "Close onboarding"}"
          >
            ${editingSession
              ? '<i class="ph ph-arrow-left" aria-hidden="true"></i>'
              : "×"}
          </button>

          <h2 id="gsObHeading">
            ${editingSession
              ? "Edit Food Profile"
              : "Create your Food Profile"}
          </h2>

          ${progressMarkup()}
        </div>

        <div class="gs-ob-content">
          ${screenContent()}
        </div>

        <p
          class="gs-ob-error"
          id="gsObError"
          role="alert"
        ></p>

        <div class="gs-ob-actions">
          <button
            type="button"
            id="gsObBack"
            class="gs-ob-back"
          >
            Back
          </button>

          <button
            type="button"
            id="gsObNext"
            class="gs-ob-next"
          >
            ${step === 3 ? "Finish" : "Next"}
          </button>
        </div>
      </div>
    `;

    document.getElementById("gsObClose")
      .addEventListener("click", () => {
        if (editingSession) {
          showManageProfiles();
        } else {
          close();
        }
      });

    document.getElementById("gsObBack")
      .addEventListener("click", () => {
        collectStep();

        if (editingSession || editingSection) {
          if (step === 3) {
            if (editingSession) {
              showManageProfiles();
            } else {
              step = 2;
              render();
            }
          } else {
            editingSection = false;
            step = 3;
            render();
          }
        } else if (step === 0) {
          close();
        } else {
          step--;
          render();
        }
      });

    document.getElementById("gsObNext")
      .addEventListener("click", next);

    root().querySelectorAll("[data-edit]")
      .forEach(button => {
        button.addEventListener("click", () => {
          editingSection = true;
          step = Number(button.dataset.edit);
          render();
        });
      });

    const image = document.getElementById("gsObImage");

    if (image) {
      image.addEventListener("change", async event => {
        const file = event.target.files?.[0];
        if (!file) return;

        try {
          profile.image = await resizeImage(file);
          collectStep();
          render();
        } catch (error) {
          showError("Could not read this image.");
        }
      });
    }
  }

  function showError(message) {
    const element = document.getElementById("gsObError");

    if (element) {
      element.textContent = message;
    }
  }

  function collectStep() {
    if (step === 0) {
      const input = document.getElementById("gsObName");

      if (input) {
        profile.name = input.value.trim();
      }
    }

    if (step === 1) {
      for (const group of [
        "allergies",
        "intolerances",
        "diets"
      ]) {
        profile[group] = [
          ...root().querySelectorAll(
            `input[data-group="${group}"]:checked`
          )
        ].map(item => item.value);
      }
    }

    if (step === 2) {
      profile.minMeals = Number(
        document.getElementById("gsObMinMeals")
          ?.value || 3
      );

      profile.dislikes =
        document.getElementById("gsObDislikes")
          ?.value.trim() || "";
    }
  }

  function next() {
    collectStep();
    showError("");

    if (step === 0 && !profile.name) {
      showError("Please enter a name.");
      return;
    }

    if (step < 3) {
      if (editingSection) {
        editingSection = false;
        step = 3;
      } else {
        step++;
      }

      render();
      return;
    }

    finish();
  }

  function finish() {
    const saved = readProfiles();

    if (!profile.id) {
      profile.id = (
        window.crypto?.randomUUID?.() ||
        "profile-" + Date.now()
      );
    }

    if (editingIndex === null) {
      saved.push(profile);
    } else {
      saved[editingIndex] = profile;
    }

    if (!saveProfiles(saved)) {
      showError(
        "Could not save this profile. " +
        "Try a smaller profile picture."
      );
      return;
    }

    close();

    window.dispatchEvent(
      new CustomEvent("grub-profile-saved", {
        detail: {
          profile: appProfile(profile)
        }
      })
    );
  }

  // Resize profile photos to avoid storage limits.
  async function resizeImage(file) {
    if (!file.type.startsWith("image/")) {
      throw new Error("Not an image");
    }

    const dataURL = await new Promise(
      (resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      }
    );

    const image = new Image();
    image.src = dataURL;
    await image.decode();

    const canvas = document.createElement("canvas");
    canvas.width = 180;
    canvas.height = 180;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("No canvas context");
    }

    const size = Math.min(
      image.width,
      image.height
    );

    const sx = (image.width - size) / 2;
    const sy = (image.height - size) / 2;

    context.drawImage(
      image,
      sx,
      sy,
      size,
      size,
      0,
      0,
      180,
      180
    );

    return canvas.toDataURL("image/jpeg", 0.75);
  }

  function addLaunchButton(container, text) {
    if (!container) return;

    const existing = container.querySelector(
      ".gs-ob-launch"
    );

    if (existing) return;

    const button = document.createElement("button");

    button.type = "button";
    button.className = "gs-ob-launch";
    button.textContent = text;

    button.style.setProperty(
      "background-color", "#ffffff", "important"
    );

    button.style.setProperty(
      "color", "#591536", "important"
    );

    button.style.setProperty(
      "border", "2px solid #591536", "important"
    );

    button.style.setProperty(
      "border-radius", "17px", "important"
    );

    button.addEventListener(
      "click",
      () => open()
    );

    container.appendChild(button);
  }

  // Permanent demo profile data.
  // General dietary restrictions are preserved exactly.
  const DEMO_DATA = [
    {
      id: "demo-jamie",
      name: "Jamie",
      diets: ["Vegan"],
      minMeals: 5
    },
    {
      id: "demo-gus",
      name: "Gus",
      legacyRestrictions: ["Nut Allergy"],
      legacyFilters: ["nutSafe"],
      minMeals: 3
    },
    {
      id: "demo-brad",
      name: "Brad",
      legacyRestrictions: [
        "Gluten Free",
        "Seafood Allergy"
      ],
      legacyFilters: [
        "glutenFree",
        "seafoodSafe"
      ],
      minMeals: 3
    }
  ];

  function installManageStyles() {
    if (document.getElementById("gsManageStyles")) {
      return;
    }

    const style = document.createElement("style");
    style.id = "gsManageStyles";

    style.textContent = `
      /* Pencil on Who's Attending Today? */

      #gsManageProfilesButton {
        position: absolute;
        top: calc(28px + env(safe-area-inset-top));
        right: 16px;
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        padding: 0;
        border: 2px solid #591536;
        border-radius: 14px;
        background: #ffffff;
        color: #591536;
        box-shadow: 0 5px 12px rgba(0,0,0,.18);
        font-size: 23px;
        cursor: pointer;
        z-index: 5;
      }

      /* Editor back arrow */

      #gsOnboarding .gs-editor-back {
        left: 10px !important;
        right: auto !important;
      }

      /* Manage Food Profiles layout */

      #gsOnboarding .gs-manage-screen {
        display: flex !important;
        flex-direction: column !important;
      }

      #gsOnboarding .gs-manage-top {
        position: relative;
        flex: 0 0 auto;
      }

      #gsOnboarding .gs-manage-back {
        position: absolute;
        top: 8px;
        left: 6px;
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        padding: 0;
        border: 0;
        background: transparent;
        color: #111111;
        font-size: 25px;
        cursor: pointer;
        z-index: 2;
      }

      /* Profile list */

      #gsOnboarding .gs-manage-list {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        gap: 14px;
        min-height: 0;
        width: 100%;
        box-sizing: border-box;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 18px 16px 24px;
      }

      /* Burgundy cards */

      #gsOnboarding .gs-manage-card {
        flex: 0 0 auto;
        width: 100%;
        box-sizing: border-box;
        min-height: 88px;
        padding: 13px 16px;
        border-radius: 20px;
        background: #591536;
        color: #ffffff;
        box-shadow: 0 6px 16px rgba(0,0,0,.16);
      }

      /* Edit buttons inside cards */

      #gsOnboarding .gs-manage-edit {
        display: grid;
        place-items: center;
        width: 46px;
        height: 46px;
        flex: 0 0 46px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: #ffffff;
        color: #591536;
        font-size: 23px;
        cursor: pointer;
      }

      /* Bottom Create New Profile button */

      #gsOnboarding .gs-manage-actions {
        flex: 0 0 auto;
        width: 100%;
        box-sizing: border-box;
        padding:
          12px
          16px
          calc(20px + env(safe-area-inset-bottom));
      }

      #gsOnboarding #gsManageCreate {
        display: block !important;
        width: 100% !important;
        max-width: none !important;
        min-height: 60px;
        margin: 0 !important;
        box-sizing: border-box;
        padding: 12px 16px;
        border: 0;
        border-radius: 20px;
        background: #b65c91;
        color: #ffffff;
        font-size: clamp(16px, 4.4vw, 22px);
        font-weight: 700;
        box-shadow: 0 6px 14px rgba(0,0,0,.15);
        cursor: pointer;
      }

      /* Narrow phones */

      @media (max-width: 400px) {
        #gsOnboarding .gs-manage-card {
          padding: 10px 12px;
        }

        #gsOnboarding .gs-manage-list {
          gap: 12px;
          padding: 12px 12px 20px;
        }

        #gsOnboarding .gs-manage-actions {
          padding-left: 12px;
          padding-right: 12px;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function showManageProfiles() {
    // Reuse the cards already displayed by script.js.
    const cards = [
      ...document.querySelectorAll(
        "#userList .user-card"
      )
    ];

    const saved = readProfiles();

    const extra = saved.filter(
      item => !DEMO_DATA.some(
        demo => demo.id === item.id
      )
    );

    root().innerHTML = `
      <div
        class="gs-ob-screen gs-manage-screen"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gsManageHeading"
      >
        <div class="gs-ob-top gs-manage-top">

          <button
            type="button"
            class="gs-manage-back"
            id="gsManageBack"
            aria-label="Back to Who's Attending Today"
          >
            <i
              class="ph ph-arrow-left"
              aria-hidden="true"
            ></i>
          </button>

          <h2 id="gsManageHeading">
            Manage Food Profiles
          </h2>
        </div>

        <div
          id="gsManageList"
          class="user-list gs-manage-list"
        ></div>

        <div class="gs-manage-actions">
          <button
            type="button"
            id="gsManageCreate"
          >
            Create New Profile
          </button>
        </div>
      </div>
    `;

    const list = document.getElementById(
      "gsManageList"
    );

    cards.forEach((card, index) => {
      
      const template =
        DEMO_DATA.find(
          demo => demo.id === card.dataset.profileId
        ) ||
        saved.find(
          item => item.id === card.dataset.profileId
        );


      if (!template) return;

      const stored = saved.find(
        item => item.id === template.id
      );

      const selected = !!card.querySelector(
        ".user-add-button.selected"
      );

      const source = {
        ...emptyProfile(),
        ...template,
        ...(stored || {}),

        name:
          card.querySelector(".user-name")
            ?.textContent.trim() || "Profile",

        image:
          card.querySelector(".profile-photo img")
            ?.getAttribute("src") || "",

        selected
      };

      // Clone the original burgundy card.
      const copy = card.cloneNode(true);

      copy.classList.add("gs-manage-card");

      // Replace its plus button with an edit button.
      const edit = copy.querySelector(
        ".user-add-button"
      );

      if (!edit) return;

      edit.className = "gs-manage-edit";

      edit.setAttribute(
        "aria-label",
        `Edit ${source.name}`
      );

      edit.innerHTML = `
        <i
          class="ph ph-pencil-simple"
          aria-hidden="true"
        ></i>
      `;

      edit.addEventListener("click", () => {
        open(source);
      });


      // Put Edit and Delete buttons next to each other.
      const actions = document.createElement("div");

      Object.assign(actions.style, {
        display: "flex",
        alignItems: "center",
        gap: "10px",
        marginLeft: "auto",
        flexShrink: "0"
      });

      edit.replaceWith(actions);
      actions.appendChild(edit);

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "gs-manage-delete";

      deleteButton.setAttribute(
        "aria-label",
        `Delete ${source.name}`
      );

      deleteButton.innerHTML = `
        <i class="ph ph-trash"
           aria-hidden="true"></i>
      `;

      Object.assign(deleteButton.style, {
        display: "grid",
        placeItems: "center",
        width: "46px",
        height: "46px",
        flex: "0 0 46px",
        padding: "0",
        border: "0",
        borderRadius: "50%",
        background: "#ffffff",
        color: "#591536",
        fontSize: "23px",
        cursor: "pointer"
      });

      deleteButton.addEventListener("click", () => {
        const confirmed = window.confirm(
          `Delete ${source.name}'s food profile?`
        );

        if (!confirmed) return;

        const remaining = readProfiles().filter(
          item => item.id !== source.id
        );

        if (!saveProfiles(remaining)) {
          window.alert("Could not delete this profile.");
          return;
        }

        window.dispatchEvent(
          new CustomEvent("grub-profile-deleted", {
            detail: { id: source.id }
          })
        );

        showManageProfiles();
      });

      actions.appendChild(deleteButton);


      // Preserve the default avatar fallback.
      const photo = copy.querySelector(
        ".profile-photo img"
      );

      if (photo) {
        photo.addEventListener(
          "error",
          () => {
            photo.src =
              "./grub-scrub-default-profile.png";
          },
          { once: true }
        );
      }

      list.appendChild(copy);
    });

    document.getElementById("gsManageBack")
      .addEventListener("click", close);

    document.getElementById("gsManageCreate")
      .addEventListener("click", () => open());

    root().hidden = false;

    document.body.classList.add(
      "gs-onboarding-open"
    );
  }

  function initialize() {
    installManageStyles();

    // Existing onboarding overlay.
    let overlay = document.getElementById(
      "gsOnboarding"
    );

    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "gsOnboarding";
      overlay.hidden = true;
      document.body.appendChild(overlay);
    }

    // Keep the original home-screen Create Profile button.
    addLaunchButton(
      document.querySelector(
        "#screen-title .title-content"
      ),
      "CREATE PROFILE"
    );

    // Replace the old inline Create Profile button
    // with the top-right Edit Profiles pencil.
    const profilePage = document.querySelector(
      "#screen-users .profiles-page"
    );

    if (profilePage) {
      profilePage.querySelector(
        ".gs-ob-launch-inline"
      )?.remove();

      profilePage.style.position = "relative";

      if (!document.getElementById(
        "gsManageProfilesButton"
      )) {
        const pencil = document.createElement("button");

        pencil.type = "button";
        pencil.id = "gsManageProfilesButton";

        pencil.setAttribute(
          "aria-label",
          "Manage food profiles"
        );

        pencil.innerHTML = `
          <i
            class="ph ph-pencil-simple"
            aria-hidden="true"
          ></i>
        `;

        pencil.addEventListener(
          "click",
          showManageProfiles
        );

        profilePage.appendChild(pencil);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initialize,
      { once: true }
    );
  } else {
    initialize();
  }
})();
