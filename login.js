document.addEventListener("DOMContentLoaded", function () {
  // =========================
  // USERS SETUP
  // =========================
  let users = JSON.parse(localStorage.getItem("users")) || [];

  // Create default admin if missing
  if (!users.find(u => u.username === "admin")) {
    users.push({
      username: "admin",
      password: "admin123",
      role: "admin",
      profilePic: ""
    });
    localStorage.setItem("users", JSON.stringify(users));
  }

  const loginForm = document.getElementById("loginForm");
  const loginError = document.getElementById("loginError");
  const registerForm = document.getElementById("registerForm");
  const registerError = document.getElementById("registerError");

  // =========================
  // LOGIN
  // =========================
  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    const user = users.find(u => u.username === username && u.password === password);

    if (user) {
      localStorage.setItem("loggedIn", "true");
      localStorage.setItem("currentUser", JSON.stringify(user));
      window.location.href = "index.html";
    } else {
      loginError.textContent = "Invalid username or password!";
    }
  });

  // =========================
  // REGISTER
  // =========================
  registerForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const username = document.getElementById("regUsername").value.trim();
    const password = document.getElementById("regPassword").value;
    const profilePicFile = document.getElementById("regProfilePic")?.files[0];

    if (users.find(u => u.username === username)) {
      registerError.textContent = "Username already taken!";
      return;
    }

    const newUser = { username, password, role: "staff", profilePic: "" };

    if (profilePicFile) {
      const reader = new FileReader();
      reader.onload = function () {
        newUser.profilePic = reader.result;
        users.push(newUser);
        localStorage.setItem("users", JSON.stringify(users));
        alert("Registration successful! Please login.");
        registerForm.reset();
      };
      reader.readAsDataURL(profilePicFile);
    } else {
      users.push(newUser);
      localStorage.setItem("users", JSON.stringify(users));
      alert("Registration successful! Please login.");
      registerForm.reset();
    }
  });
});