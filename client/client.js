const isDurationField = (el) =>
  el &&
  (el.name === "startDate" ||
    el.name === "startTime" ||
    el.name === "endDate" ||
    el.name === "endTime");

/**
 * Validates start/end date and time inputs (#37).
 * Allows overnight durations (endDate > startDate) and unfinished entries
 * (both endDate and endTime empty), while rejecting end < start or partial end inputs.
 */
export const validateDurationInputs = ({
  startDate,
  startTime,
  endDate,
  endTime,
}) => {
  if (!startDate || !startTime || !endDate || !endTime) {
    return true;
  }

  endDate.setCustomValidity("");
  endTime.setCustomValidity("");

  if (startDate.value) {
    endDate.min = startDate.value;
  } else {
    endDate.removeAttribute?.("min");
    endDate.min = "";
  }

  if (endDate.value && startDate.value && endDate.value === startDate.value) {
    endTime.min = startTime.value || "";
  } else {
    endTime.removeAttribute?.("min");
    endTime.min = "";
  }

  const hasEndDate = Boolean(endDate.value);
  const hasEndTime = Boolean(endTime.value);

  if (hasEndDate && !hasEndTime) {
    endTime.setCustomValidity("Please enter an end time.");
    return false;
  }
  if (!hasEndDate && hasEndTime) {
    endDate.setCustomValidity("Please enter an end date.");
    return false;
  }

  if (hasEndDate && hasEndTime && startDate.value && startTime.value) {
    const start = new Date(`${startDate.value}T${startTime.value}`);
    const end = new Date(`${endDate.value}T${endTime.value}`);
    if (
      !Number.isNaN(start.getTime()) &&
      !Number.isNaN(end.getTime()) &&
      end < start
    ) {
      endTime.setCustomValidity("End time cannot be before start time.");
      return false;
    }
  }

  return true;
};

export const setupDurationValidation = (doc = document) => {
  const formContainer = doc.querySelector(".form");
  if (!formContainer) return;

  const getFields = () => ({
    startDate: formContainer.querySelector('input[name="startDate"]'),
    startTime: formContainer.querySelector('input[name="startTime"]'),
    endDate: formContainer.querySelector('input[name="endDate"]'),
    endTime: formContainer.querySelector('input[name="endTime"]'),
  });

  const fields = getFields();
  if (!fields.endDate || !fields.endTime) return;

  validateDurationInputs(fields);

  const onInput = (event) => {
    if (isDurationField(event.target)) {
      validateDurationInputs(getFields());
    }
  };

  formContainer.addEventListener("input", onInput);
  formContainer.addEventListener("change", onInput);
};

export const setupDeleteConfirmation = (doc = document, win = window) => {
  doc.addEventListener("submit", (event) => {
    const form = event.target;
    const confirmMessage = form?.dataset?.confirm;
    if (confirmMessage && !win.confirm(confirmMessage)) {
      event.preventDefault();
    }
  });
};

export const setupServiceWorkerUpdates = (
  nav = navigator,
  doc = document,
  win = window,
) => {
  if (!("serviceWorker" in nav)) return;

  let hadController = Boolean(nav.serviceWorker.controller);
  let refreshing = false;
  let isDirty = false;
  let pendingReload = false;

  const markDirty = (event) => {
    const target = event.target;
    if (
      target &&
      typeof target.closest === "function" &&
      target.closest(".form") &&
      !target.closest(".deleteForm")
    ) {
      isDirty = true;
    }
  };

  doc.addEventListener("input", markDirty);
  doc.addEventListener("change", markDirty);
  doc.addEventListener("submit", () => {
    isDirty = false;
  });

  const showUpdateNotice = () => {
    const main = doc.querySelector("main");
    if (!main || doc.querySelector(".sw-update-banner")) return;

    const banner = doc.createElement("div");
    banner.className = "sw-update-banner";
    banner.setAttribute("role", "status");

    const text = doc.createElement("span");
    text.textContent = "A new version is available. ";

    const button = doc.createElement("button");
    button.type = "button";
    button.textContent = "Reload";
    button.addEventListener("click", () => {
      win.location.reload();
    });

    banner.appendChild(text);
    banner.appendChild(button);
    main.prepend(banner);
  };

  nav.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController) {
      hadController = true;
      return;
    }
    if (refreshing) return;

    if (isDirty) {
      pendingReload = true;
      showUpdateNotice();
      return;
    }

    refreshing = true;
    win.location.reload();
  });

  nav.serviceWorker.register("/sw.js");
  return {
    get isDirty() {
      return isDirty;
    },
    get pendingReload() {
      return pendingReload;
    },
  };
};

export const setupKeyboardShortcuts = (doc = document, win = window) => {
  doc.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && win.location?.hash === "#add-nav") {
      win.location.hash = "#remove-nav";
      doc.querySelector('footer a[href~="#add-nav"]')?.focus?.();
    }
  });
};

export const initClient = (win = globalThis) => {
  if (!win.document || !win.navigator) return;
  setupDeleteConfirmation(win.document, win);
  setupDurationValidation(win.document);
  setupServiceWorkerUpdates(win.navigator, win.document, win);
  setupKeyboardShortcuts(win.document, win);
};

if (typeof window !== "undefined" && typeof document !== "undefined") {
  initClient(window);
}
