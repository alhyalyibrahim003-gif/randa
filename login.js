// ========== إعدادات ==========
var GAS_URL = "https://script.google.com/macros/s/AKfycbxpaJk4NJPcRva96zm41JhMHsdguZwZDgndB8lmZidmxMueJb4fpSbybRqQs5CQLVpx/exec"; // استبدل برابطك

// ========== عناصر الصفحة ==========
var htmlTag = document.getElementById("htmlTag");
var langSwitcher = document.getElementById("langSwitcher");
var tabSignup = document.getElementById("tabSignup");
var tabLogin = document.getElementById("tabLogin");
var signupForm = document.getElementById("signupForm");
var loginForm = document.getElementById("loginForm");
var verifySection = document.getElementById("verifySection");
var tabsContainer = document.getElementById("tabsContainer");
var signupName = document.getElementById("signupName");
var signupAge = document.getElementById("signupAge");
var signupEmail = document.getElementById("signupEmail");
var signupPass = document.getElementById("signupPass");
var signupConfirm = document.getElementById("signupConfirm");
var signupBtn = document.getElementById("signupBtn");
var signupError = document.getElementById("signupError");
var loginEmail = document.getElementById("loginEmail");
var loginPass = document.getElementById("loginPass");
var loginBtn = document.getElementById("loginBtn");
var loginError = document.getElementById("loginError");
var verifyCode = document.getElementById("verifyCode");
var verifyBtn = document.getElementById("verifyBtn");
var verifyError = document.getElementById("verifyError");

// بيانات مؤقتة
var pendingUser = null;
var expectedOTP = "";

// ========== الترجمة ==========
var langData = {
    ar: {
        loginTitle: "تسجيل الدخول",
        welcome: "📱 مرحباً بك",
        signupTab: "إنشاء حساب",
        loginTab: "تسجيل دخول",
        namePlaceholder: "الاسم (حد أقصى 8 أحرف)",
        agePlaceholder: "العمر",
        emailPlaceholder: "البريد الإلكتروني",
        passPlaceholder: "كلمة المرور (8 أحرف على الأقل)",
        confirmPlaceholder: "تأكيد كلمة المرور",
        signupBtn: "تسجيل",
        loginBtn: "دخول",
        verifyMsg: "تم إرسال رمز التحقق إلى بريدك الإلكتروني",
        codePlaceholder: "أدخل الرمز (6 أرقام)",
        verifyBtn: "تأكيد",
        suspendedMsg: "تم تعليق حسابك. يرجى التواصل مع الدعم.",
        errors: {
            required: "جميع الحقول مطلوبة",
            nameMax: "الاسم لا يزيد عن 8 أحرف",
            passMin: "كلمة المرور 8 أحرف على الأقل",
            passMatch: "كلمة المرور غير متطابقة",
            invalidCode: "الرمز يجب أن يكون 6 أرقام",
            wrongCode: "رمز التحقق غير صحيح",
            loginRequired: "البريد وكلمة المرور مطلوبان",
            loginFailed: "البريد أو كلمة المرور غير صحيحة",
            connectionError: "حدث خطأ في الاتصال",
            emailExists: "البريد الإلكتروني مسجل بالفعل",
            emailFailed: "فشل إرسال البريد الإلكتروني"
        }
    },
    en: {
        loginTitle: "Login",
        welcome: "📱 Welcome",
        signupTab: "Sign Up",
        loginTab: "Login",
        namePlaceholder: "Name (max 8 chars)",
        agePlaceholder: "Age",
        emailPlaceholder: "Email",
        passPlaceholder: "Password (min 8 chars)",
        confirmPlaceholder: "Confirm Password",
        signupBtn: "Sign Up",
        loginBtn: "Login",
        verifyMsg: "Verification code sent to your email",
        codePlaceholder: "Enter code (6 digits)",
        verifyBtn: "Verify",
        suspendedMsg: "Your account has been suspended. Please contact support.",
        errors: {
            required: "All fields required",
            nameMax: "Name max 8 chars",
            passMin: "Password min 8 chars",
            passMatch: "Passwords do not match",
            invalidCode: "Code must be 6 digits",
            wrongCode: "Invalid code",
            loginRequired: "Email and password required",
            loginFailed: "Invalid credentials",
            connectionError: "Connection error",
            emailExists: "Email already registered",
            emailFailed: "Failed to send email"
        }
    }
};

var currentLang = localStorage.getItem("appLang") || "ar";

function updateLanguage(lang) {
    currentLang = lang;
    localStorage.setItem("appLang", lang);

    if (lang === "ar") {
        htmlTag.setAttribute("dir", "rtl");
        langSwitcher.innerHTML = "🇬🇧 English";
    } else {
        htmlTag.setAttribute("dir", "ltr");
        langSwitcher.innerHTML = "🇸🇦 العربية";
    }

    document.title = langData[lang].loginTitle;

    document.querySelectorAll("[data-lang]").forEach(function(el) {
        var key = el.getAttribute("data-lang");
        if (langData[lang][key]) el.innerText = langData[lang][key];
    });

    document.querySelectorAll("[data-lang-placeholder]").forEach(function(el) {
        var key = el.getAttribute("data-lang-placeholder");
        if (langData[lang][key]) el.placeholder = langData[lang][key];
    });
}

langSwitcher.addEventListener("click", function() {
    updateLanguage(currentLang === "ar" ? "en" : "ar");
});
updateLanguage(currentLang);

// ========== التبويبات ==========
tabSignup.addEventListener("click", function() {
    tabSignup.classList.add("active");
    tabLogin.classList.remove("active");
    signupForm.classList.remove("hidden");
    loginForm.classList.add("hidden");
    verifySection.classList.add("hidden");
    loginError.innerText = "";
    signupError.innerText = "";
});

tabLogin.addEventListener("click", function() {
    tabLogin.classList.add("active");
    tabSignup.classList.remove("active");
    loginForm.classList.remove("hidden");
    signupForm.classList.add("hidden");
    verifySection.classList.add("hidden");
    loginError.innerText = "";
    signupError.innerText = "";
});

// ========== دالة التسجيل ==========
signupBtn.onclick = function() {
    var name = signupName.value.trim();
    var age = signupAge.value.trim();
    var email = signupEmail.value.trim();
    var pass = signupPass.value.trim();
    var conf = signupConfirm.value.trim();

    signupError.innerText = "";

    if (!name || !age || !email || !pass || !conf) {
        signupError.innerText = langData[currentLang].errors.required;
        return;
    }
    if (name.length > 8) {
        signupError.innerText = langData[currentLang].errors.nameMax;
        return;
    }
    if (pass.length < 8) {
        signupError.innerText = langData[currentLang].errors.passMin;
        return;
    }
    if (pass !== conf) {
        signupError.innerText = langData[currentLang].errors.passMatch;
        return;
    }

    signupBtn.disabled = true;
    signupBtn.innerText = langData[currentLang].signupBtn + "...";

    var formData = new FormData();
    formData.append("action", "send_otp");
    formData.append("name", name);
    formData.append("email", email);

    fetch(GAS_URL, {
        method: "POST",
        body: formData
    })
    .then(function(response) {
        return response.json();
    })
    .then(function(data) {
        if (data.status === "success") {
            expectedOTP = data.otp;
            pendingUser = { name: name, age: age, email: email, password: pass };

            tabsContainer.classList.add("hidden");
            signupForm.classList.add("hidden");
            loginForm.classList.add("hidden");
            verifySection.classList.remove("hidden");
        } else if (data.message === "email_exists") {
            signupError.innerText = langData[currentLang].errors.emailExists;
        } else if (data.message === "email_failed") {
            signupError.innerText = langData[currentLang].errors.emailFailed;
        } else {
            signupError.innerText = data.message || langData[currentLang].errors.connectionError;
        }
        signupBtn.disabled = false;
        signupBtn.innerText = langData[currentLang].signupBtn;
    })
    .catch(function(err) {
        console.error(err);
        signupError.innerText = langData[currentLang].errors.connectionError;
        signupBtn.disabled = false;
        signupBtn.innerText = langData[currentLang].signupBtn;
    });
};

// ========== دالة التحقق ==========
verifyBtn.onclick = function() {
    var code = verifyCode.value.trim();
    verifyError.innerText = "";

    if (code === "") {
        verifyError.innerText = langData[currentLang].errors.required;
        return;
    }
    if (code.length !== 6 || isNaN(code)) {
        verifyError.innerText = langData[currentLang].errors.invalidCode;
        return;
    }
    if (!pendingUser) {
        verifyError.innerText = "حدث خطأ، الرجاء إعادة التسجيل.";
        return;
    }

    if (code !== expectedOTP) {
        verifyError.innerText = langData[currentLang].errors.wrongCode;
        return;
    }

    verifyBtn.disabled = true;
    verifyBtn.innerText = langData[currentLang].verifyBtn + "...";

    var formData = new FormData();
    formData.append("action", "signup");
    formData.append("name", pendingUser.name);
    formData.append("age", pendingUser.age);
    formData.append("email", pendingUser.email);
    formData.append("password", pendingUser.password);

    fetch(GAS_URL, {
        method: "POST",
        body: formData
    })
    .then(function(response) {
        return response.json();
    })
    .then(function(data) {
        if (data.status === "success") {
            delete pendingUser.password;
            sessionStorage.setItem("user", JSON.stringify(pendingUser));
            window.location.href = "app.html";
        } else {
            verifyError.innerText = data.message || langData[currentLang].errors.connectionError;
        }
        verifyBtn.disabled = false;
        verifyBtn.innerText = langData[currentLang].verifyBtn;
    })
    .catch(function(err) {
        console.error(err);
        verifyError.innerText = langData[currentLang].errors.connectionError;
        verifyBtn.disabled = false;
        verifyBtn.innerText = langData[currentLang].verifyBtn;
    });
};

// ========== دالة تسجيل الدخول ==========
loginBtn.onclick = function() {
    var email = loginEmail.value.trim();
    var pass = loginPass.value.trim();

    loginError.innerText = "";

    if (!email || !pass) {
        loginError.innerText = langData[currentLang].errors.loginRequired;
        return;
    }

    loginBtn.disabled = true;
    loginBtn.innerText = langData[currentLang].loginBtn + "...";

    var formData = new FormData();
    formData.append("action", "login");
    formData.append("email", email);
    formData.append("password", pass);

    fetch(GAS_URL, {
        method: "POST",
        body: formData
    })
    .then(function(response) {
        return response.json();
    })
    .then(function(data) {
        if (data.status === "success") {
            sessionStorage.setItem("user", JSON.stringify(data.user));
            window.location.href = "app.html";
        } else {
            loginError.innerText = data.message || langData[currentLang].errors.loginFailed;
        }
        loginBtn.disabled = false;
        loginBtn.innerText = langData[currentLang].loginBtn;
    })
    .catch(function(err) {
        console.error(err);
        loginError.innerText = langData[currentLang].errors.connectionError;
        loginBtn.disabled = false;
        loginBtn.innerText = langData[currentLang].loginBtn;
    });
};