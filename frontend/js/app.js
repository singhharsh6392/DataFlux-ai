// DataOS Master State & Global Tab Controller
const state = {
  activeTab: "overview",
  currentDataset: "ecommerce_sales",
  datasets: [],
  currentUser: {
    email: "analyst@enterprise.com",
    name: "Senior BI Analyst",
    role: "DataAnalyst",
  },
};

const DEMO_ACCOUNT = {
  email: "analyst@dataos.ai",
  password: "analyst123",
};

let appInitialized = false;

window.switchTab = function (tabName) {
  document.body.classList.remove("open");
  document.getElementById("location").textContent = document.querySelector(
    '[data-tab="' + tabName + '"]',
  ).textContent;
  state.activeTab = tabName;

  // Update all navigation items (matching both .nav-item and .nav-tab)
  document.querySelectorAll(".nav-item, .nav-tab").forEach((el) => {
    if (el.getAttribute("data-tab") === tabName) {
      el.classList.add("active");
    } else {
      el.classList.remove("active");
    }
  });

  // Toggle panes
  document
    .querySelectorAll(".tab-pane")
    .forEach((p) => p.classList.add("hidden"));
  const target = document.getElementById(`pane-${tabName}`);
  if (target) {
    target.classList.remove("hidden");
  }

  loadCurrentTab();
  window.scrollTo({ top: 0, behavior: "smooth" });
};

document.addEventListener("DOMContentLoaded", async () => {
  lucide.createIcons();
  initLogin();
});

async function initializeApp() {
  if (appInitialized) return;
  appInitialized = true;
  initNavListeners();
  await loadDatasets();
  initDatasetSelector();
  loadCurrentTab();
  if (window.NLQModule) window.NLQModule.init();
}

function initLogin() {
  const screen = document.getElementById("login-screen");
  const form = document.getElementById("login-form");
  const emailInput = document.getElementById("login-email");
  const passwordInput = document.getElementById("login-password");
  const error = document.getElementById("login-error");
  const submit = document.getElementById("login-submit");
  const demoButton = document.getElementById("use-demo-account");
  const togglePassword = document.getElementById("toggle-password");

  if (!screen || !form) return;

  const savedSession = sessionStorage.getItem("dataflux-demo-session");
  if (savedSession) {
    try {
      unlockApplication(JSON.parse(savedSession));
      return;
    } catch {
      sessionStorage.removeItem("dataflux-demo-session");
    }
  }

  demoButton.addEventListener("click", () => {
    emailInput.value = DEMO_ACCOUNT.email;
    passwordInput.value = DEMO_ACCOUNT.password;
    error.textContent = "";
    form.requestSubmit();
  });

  togglePassword.addEventListener("click", () => {
    const showing = passwordInput.type === "text";
    passwordInput.type = showing ? "password" : "text";
    togglePassword.setAttribute(
      "aria-label",
      showing ? "Show password" : "Hide password",
    );
    togglePassword.innerHTML = showing
      ? '<i data-lucide="eye"></i>'
      : '<i data-lucide="eye-off"></i>';
    lucide.createIcons();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    error.textContent = "";
    submit.disabled = true;
    submit.textContent = "Signing in...";

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailInput.value.trim(),
          password: passwordInput.value,
        }),
      });
      const responseText = await response.text();
      let result;
      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          response.ok
            ? "The server returned an invalid login response."
            : "The server could not process login. Please try again.",
        );
      }
      if (!response.ok || !result.authenticated) {
        throw new Error(result.detail || result.error || "Invalid credentials");
      }
      sessionStorage.setItem(
        "dataflux-demo-session",
        JSON.stringify(result),
      );
      unlockApplication(result);
    } catch (loginError) {
      error.textContent = loginError.message;
    } finally {
      submit.disabled = false;
      submit.textContent = "Sign in to workspace";
    }
  });
}

function unlockApplication(session) {
  state.currentUser = {
    email: session.email,
    name: session.name,
    role: session.role,
  };
  document.getElementById("login-screen").classList.add("hidden");
  const userName = document.getElementById("workspace-user-name");
  if (userName) {
    userName.innerHTML = `${escapeHTML(session.name)}<br><span>${escapeHTML(session.role)}</span>`;
  }
  initializeApp();
}

function escapeHTML(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

window.logout = function () {
  sessionStorage.removeItem("dataflux-demo-session");
  document.getElementById("login-screen").classList.remove("hidden");
  document.getElementById("login-password").value = "";
  document.getElementById("login-error").textContent = "";
  document.getElementById("login-email").focus();
};

function initNavListeners() {
  document.querySelectorAll(".nav-item, .nav-tab").forEach((item) => {
    item.addEventListener("click", () => {
      const tab = item.getAttribute("data-tab");
      if (tab) window.switchTab(tab);
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const logoutButton = document.getElementById("logout-button");
  if (logoutButton) logoutButton.addEventListener("click", window.logout);
});

async function loadDatasets() {
  try {
    const res = await fetch("/api/datasets/list");
    const data = await res.json();
    state.datasets = data.datasets || [];
    updateDatasetDropdown();
  } catch (e) {
    console.error("Failed to load datasets", e);
  }
}

function updateDatasetDropdown() {
  const select = document.getElementById("global-dataset-select");
  if (!select) return;
  select.replaceChildren(
    ...state.datasets.map(
      (d) => new Option(d.name, d.name, false, d.name === state.currentDataset),
    ),
  );
}

function initDatasetSelector() {
  const select = document.getElementById("global-dataset-select");
  if (!select) return;
  select.addEventListener("change", (e) => {
    state.currentDataset = e.target.value;
    showToast(`Switched active dataset to: ${state.currentDataset}`, "info");
    loadCurrentTab();
  });
}

function loadCurrentTab() {
  if (["overview", "scenario", "quality"].includes(state.activeTab))
    return Studio.load(state.activeTab, state.currentDataset);
  if (state.activeTab === "dashboards" && window.DashboardsModule) {
    window.DashboardsModule.load(state.currentDataset);
  } else if (state.activeTab === "brain" && window.BrainModule) {
    window.BrainModule.load(state.currentDataset);
  } else if (state.activeTab === "security" && window.SecurityModule) {
    window.SecurityModule.load(state.currentDataset);
  } else if (state.activeTab === "billing" && window.BillingModule) {
    window.BillingModule.load();
  } else if (state.activeTab === "canvas" && window.CanvasModule) {
    window.CanvasModule.init(state.currentDataset);
  }
}

function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const toast = document.createElement("div");
  const bg =
    type === "success"
      ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
      : type === "error"
        ? "bg-rose-500/20 border-rose-500/40 text-rose-300"
        : "bg-indigo-500/20 border-indigo-500/40 text-indigo-300";
  toast.className = `flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-md shadow-2xl transition-all duration-300 pointer-events-auto ${bg}`;
  toast.textContent = message;
  container.replaceChildren();
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}
