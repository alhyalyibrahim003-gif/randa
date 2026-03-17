// ========== التحقق من تسجيل الدخول ==========
var userStr = sessionStorage.getItem("user");
if (!userStr) {
    window.location.href = "index.html";
}
var user = JSON.parse(userStr);

document.getElementById("displayName").innerText = user.name;
document.getElementById("displayAge").innerText = user.age;

// ========== إعدادات Firebase ==========
var firebaseConfig = {
    apiKey: "AIzaSyAihDkvyBa8XaDJRNvuPHo2n-_sY3KsR-k",
    authDomain: "testy-87676.firebaseapp.com",
    databaseURL: "https://testy-87676-default-rtdb.firebaseio.com",
    projectId: "testy-87676",
    storageBucket: "testy-87676.firebasestorage.app",
    messagingSenderId: "281875165600",
    appId: "1:281875165600:web:41263c687d86e8d7e074c5"
};
firebase.initializeApp(firebaseConfig);
var db = firebase.database();
var onlineRef = db.ref("online-users");

// ========== إعدادات PeerJS ==========
var peer = new Peer({
    config: {
        'iceServers': [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' },
            { urls: 'stun:stun3.l.google.com:19302' },
            { urls: 'stun:stun4.l.google.com:19302' }
        ]
    }
});

// ========== عناصر الصفحة ==========
var remoteVideo = document.getElementById("remote");
var localVideo = document.getElementById("local");
var myIdSpan = document.getElementById("myId");
var onlineListDiv = document.getElementById("onlineList");
var chatInput = document.getElementById("chatInput");
var sendBtn = document.getElementById("sendBtn");
var messagesDiv = document.getElementById("messages");
var muteBtn = document.getElementById("muteBtn");
var flipBtn = document.getElementById("flip");
var resolutionSelect = document.getElementById("resolution");
var endCallBtn = document.getElementById("endCallBtn");
var logoutBtn = document.getElementById("logout");
var logoutDialog = document.getElementById("logoutDialog");
var confirmLogoutBtn = document.getElementById("confirmLogout");
var cancelLogoutBtn = document.getElementById("cancelLogout");
var suspendedDialog = document.getElementById("suspendedDialog");
var suspendedOkBtn = document.getElementById("suspendedOkBtn");
var emojiBtn = document.getElementById("emojiBtn");
var emojiPicker = document.getElementById("emojiPicker");
var emojis = document.querySelectorAll(".emoji");

// ========== متغيرات عامة ==========
var localStream = null;
var currentCall = null;
var currentConnection = null;
var currentCallPeerId = null;
var useFrontCamera = true;
var isMuted = false;
var myPeerId = null;
var heartbeatInterval = null;

if (endCallBtn) endCallBtn.classList.add("hidden");

// ========== تشغيل الكاميرا ==========
async function initCamera() {
    try {
        if (localStream) {
            localStream.getTracks().forEach(t => t.stop());
        }
        var constraints = {
            video: { facingMode: useFrontCamera ? "user" : "environment" },
            audio: true
        };
        localStream = await navigator.mediaDevices.getUserMedia(constraints);
        localVideo.srcObject = localStream;
        localVideo.muted = true; // منع صدى الصوت
        localVideo.style.transform = useFrontCamera ? "scaleX(-1)" : "scaleX(1)";
        
        var audioTrack = localStream.getAudioTracks()[0];
        if (audioTrack) audioTrack.enabled = !isMuted;
        
        console.log("✅ الكاميرا تعمل");
    } catch (err) {
        console.error("❌ خطأ في الكاميرا:", err);
        alert("خطأ في تشغيل الكاميرا: " + err.message);
    }
}
initCamera();

// ========== أحداث PeerJS ==========
peer.on("open", function(id) {
    myPeerId = id;
    myIdSpan.innerText = id;
    console.log("✅ معرفك:", id);
    
    // تسجيل المستخدم في Firebase
    var userStatusRef = onlineRef.child(myPeerId);
    userStatusRef.set({
        name: user.name,
        age: user.age,
        lastSeen: firebase.database.ServerValue.TIMESTAMP
    });
    
    // إزالة المستخدم عند قطع الاتصال
    userStatusRef.onDisconnect().remove();
    
    // تحديث آخر ظهور كل 10 ثوانٍ
    heartbeatInterval = setInterval(function() {
        userStatusRef.update({ lastSeen: firebase.database.ServerValue.TIMESTAMP });
    }, 10000);
});

peer.on("error", function(err) {
    console.error("❌ خطأ PeerJS:", err);
    alert("خطأ في الاتصال: " + err.type);
});

// استقبال المكالمات
peer.on("call", function(call) {
    console.log("📞 مكالمة واردة من:", call.peer);
    
    if (!localStream) {
        alert("الكاميرا لم تبدأ بعد");
        return;
    }
    
    // قبول المكالمة وإرسال الفيديو المحلي
    call.answer(localStream);
    
    // استقبال الفيديو البعيد
    call.on("stream", function(remoteStream) {
        console.log("✅ تم استقبال بث الفيديو");
        remoteVideo.srcObject = remoteStream;
        remoteVideo.play().catch(e => console.error(e));
    });
    
    call.on("close", function() {
        console.log("🔚 انتهت المكالمة");
        remoteVideo.srcObject = null;
        if (endCallBtn) endCallBtn.classList.add("hidden");
        currentCall = null;
        currentCallPeerId = null;
    });
    
    currentCall = call;
    currentCallPeerId = call.peer;
    if (endCallBtn) endCallBtn.classList.remove("hidden");
    
    // إنشاء اتصال دردشة منفصل
    var conn = peer.connect(call.peer);
    conn.on("open", function() {
        console.log("💬 اتصال دردشة مفتوح مع:", call.peer);
        currentConnection = conn;
    });
    conn.on("data", function(data) {
        displayMessage(data, "other");
    });
});

// استقبال اتصالات الدردشة المنفصلة
peer.on("connection", function(conn) {
    console.log("💬 اتصال دردشة واردة من:", conn.peer);
    conn.on("data", function(data) {
        displayMessage(data, "other");
    });
    currentConnection = conn;
});

// ========== استماع لتغييرات المتصلين ==========
onlineRef.on("value", function(snapshot) {
    var users = snapshot.val();
    onlineListDiv.innerHTML = "";
    
    if (!users) {
        onlineListDiv.innerHTML = "<span class='online-list-placeholder'>لا يوجد متصلون</span>";
        return;
    }

    var now = Date.now();
    var count = 0;
    
    for (var key in users) {
        if (key === myPeerId) continue;
        
        var u = users[key];
        // إظهار المستخدمين الذين تم تحديثهم خلال الـ 30 ثانية الماضية
        if (u.lastSeen && (now - u.lastSeen < 30000)) {
            count++;
            var btn = document.createElement("button");
            btn.className = "user-btn";
            if (key === currentCallPeerId) btn.classList.add("active");
            btn.textContent = u.name + " (" + (u.age || "?") + ")";
            btn.onclick = (function(pid) {
                return function() { toggleCall(pid); };
            })(key);
            onlineListDiv.appendChild(btn);
        }
    }
    
    if (count === 0) {
        onlineListDiv.innerHTML = "<span class='online-list-placeholder'>لا يوجد متصلون آخرون</span>";
    }
});

// ========== دالة الاتصال وإنهاء المكالمة ==========
function toggleCall(peerId) {
    if (!localStream) {
        alert("الكاميرا لم تبدأ بعد");
        return;
    }
    
    if (currentCall && currentCallPeerId === peerId) {
        // إنهاء المكالمة
        console.log("🔚 إنهاء المكالمة مع:", peerId);
        currentCall.close();
        if (currentConnection) currentConnection.close();
        currentCall = null;
        currentConnection = null;
        currentCallPeerId = null;
        remoteVideo.srcObject = null;
        if (endCallBtn) endCallBtn.classList.add("hidden");
        updateOnlineList();
    } else {
        // بدء مكالمة جديدة
        console.log("📞 بدء مكالمة مع:", peerId);
        if (currentCall) currentCall.close();
        if (currentConnection) currentConnection.close();
        
        currentCall = peer.call(peerId, localStream);
        currentCallPeerId = peerId;
        
        currentCall.on("stream", function(remoteStream) {
            console.log("✅ تم استقبال بث الفيديو من:", peerId);
            remoteVideo.srcObject = remoteStream;
            remoteVideo.play().catch(e => console.error(e));
        });
        
        currentCall.on("close", function() {
            console.log("🔚 انتهت المكالمة مع:", peerId);
            remoteVideo.srcObject = null;
            currentCall = null;
            currentConnection = null;
            currentCallPeerId = null;
            if (endCallBtn) endCallBtn.classList.add("hidden");
        });
        
        currentCall.on("error", function(err) {
            console.error("❌ خطأ في المكالمة:", err);
            alert("فشل الاتصال");
            currentCall = null;
            currentCallPeerId = null;
        });
        
        // إنشاء اتصال دردشة
        currentConnection = peer.connect(peerId);
        currentConnection.on("open", function() {
            console.log("💬 اتصال دردشة مفتوح مع:", peerId);
        });
        currentConnection.on("data", function(data) {
            displayMessage(data, "other");
        });
        
        if (endCallBtn) endCallBtn.classList.remove("hidden");
    }
}

function updateOnlineList() {
    onlineRef.once("value");
}

// ========== الدردشة ==========
function displayMessage(text, sender) {
    var msg = document.createElement("div");
    msg.className = "message" + (sender === "me" ? " me" : "");
    msg.innerText = (sender === "me" ? "أنا: " : "صديق: ") + text;
    messagesDiv.appendChild(msg);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

sendBtn.onclick = function() {
    var text = chatInput.value.trim();
    if (text === "") return;
    
    displayMessage(text, "me");
    
    if (currentConnection && currentConnection.open) {
        currentConnection.send(text);
        console.log("📤 تم إرسال الرسالة:", text);
    } else {
        alert("لا يوجد اتصال دردشة نشط");
    }
    
    chatInput.value = "";
};

chatInput.addEventListener("keypress", function(e) {
    if (e.key === "Enter") sendBtn.click();
});

// ========== أزرار التحكم ==========
flipBtn.onclick = function() {
    useFrontCamera = !useFrontCamera;
    initCamera();
};

muteBtn.onclick = function() {
    if (!localStream) return;
    var audioTrack = localStream.getAudioTracks()[0];
    if (audioTrack) {
        isMuted = !isMuted;
        audioTrack.enabled = !isMuted;
        muteBtn.innerText = isMuted ? "🔇" : "🔊";
        muteBtn.classList.toggle("muted", isMuted);
        console.log("🔊 حالة كتم الصوت:", isMuted ? "مكتوم" : "فعال");
    }
};

if (endCallBtn) {
    endCallBtn.onclick = function() {
        if (currentCall) {
            currentCall.close();
            if (currentConnection) currentConnection.close();
            currentCall = null;
            currentConnection = null;
            currentCallPeerId = null;
            remoteVideo.srcObject = null;
            endCallBtn.classList.add("hidden");
        }
    };
}

// ========== الإيموجي ==========
emojiBtn.onclick = function() {
    emojiPicker.classList.toggle("hidden");
};
emojis.forEach(function(emo) {
    emo.onclick = function() {
        chatInput.value += emo.innerText;
        emojiPicker.classList.add("hidden");
        chatInput.focus();
    };
});

// ========== تسجيل الخروج ==========
logoutBtn.onclick = function() {
    logoutDialog.classList.remove("hidden");
};

confirmLogoutBtn.onclick = function() {
    if (myPeerId) onlineRef.child(myPeerId).remove();
    if (heartbeatInterval) clearInterval(heartbeatInterval);
    if (localStream) localStream.getTracks().forEach(t => t.stop());
    if (peer) peer.destroy();
    sessionStorage.removeItem("user");
    window.location.href = "index.html";
};

cancelLogoutBtn.onclick = function() {
    logoutDialog.classList.add("hidden");
};

logoutDialog.onclick = function(e) {
    if (e.target === logoutDialog) logoutDialog.classList.add("hidden");
};
suspendedDialog.onclick = function(e) {
    if (e.target === suspendedDialog) suspendedDialog.classList.add("hidden");
};

if (suspendedOkBtn) {
    suspendedOkBtn.onclick = function() {
        suspendedDialog.classList.add("hidden");
        window.location.href = "index.html";
    };
}