async function initAdminShell(activeKey) {
    if (window.DataLoader) {
        await Promise.all([
            DataLoader.initData(),
            DataLoader.initCategories(),
            DataLoader.initAccounts(),
            DataLoader.initOrders(),
            DataLoader.initPayments(),
            DataLoader.initReviews(),
            DataLoader.initWarranties(),
            DataLoader.initSuppliers(),
            DataLoader.initKeys(),
            DataLoader.initImports()
        ]);
    }

    const currentUser = window.DataLoader
        ? DataLoader.getCurrentUser()
        : JSON.parse(localStorage.getItem("currentUser"));

    if (currentUser && window.DataLoader) {
        const freshAcc = DataLoader.getAccounts().find(a => a.uid === currentUser.uid);
        if (!freshAcc || freshAcc.status === "blocked") {
            localStorage.removeItem("currentUser");
            window.location.href = "../auth/login.html";
            return null;
        }
        currentUser.role = freshAcc.role || currentUser.role;
        localStorage.setItem("currentUser", JSON.stringify(currentUser));
    }

    if (!currentUser || (currentUser.role !== "admin" && currentUser.role !== "staff")) {
        const currentFile = window.location.pathname.split("/").pop() || "dashboard.html";
        window.location.href = `../auth/login.html?redirect=${encodeURIComponent(`../admin/${currentFile}`)}`;
        return null;
    }

    const adminOnlyPages = ["dashboard", "staff", "suppliers"];

    if (currentUser.role === "staff") {
        if (adminOnlyPages.includes(activeKey)) {
            window.location.href = "orders.html";
            return null;
        }

        document.querySelectorAll(".admin-nav-item[data-nav]").forEach(item => {
            if (adminOnlyPages.includes(item.getAttribute("data-nav"))) {
                item.style.display = "none";
            }
        });
    }

    const avatarEl = document.getElementById("adminAvatar");
    const nameEl = document.getElementById("adminUsername");
    const roleEl = document.getElementById("adminRole");

    if (avatarEl) {
        avatarEl.innerText = (currentUser.username || "A").charAt(0).toUpperCase();
    }

    if (nameEl) {
        nameEl.innerText = currentUser.username;
    }

    if (roleEl) {
        roleEl.innerText = currentUser.role === "admin" ? "Quản trị viên" : "Nhân viên";
    }

    document.querySelectorAll(".admin-nav-item[data-nav]").forEach(item => {
        item.classList.toggle("active", item.getAttribute("data-nav") === activeKey);
    });

    return currentUser;
}

function handleAdminLogout() {
    localStorage.removeItem("currentUser");
    window.location.href = "../auth/login.html";
}

function showAdminToast(htmlContent) {
    const toast = document.getElementById("toastMsg");

    if (!toast) {
        return;
    }

    toast.innerHTML = htmlContent;
    toast.classList.add("active");

    clearTimeout(window.toastTimer);

    window.toastTimer = setTimeout(() => {
        toast.classList.remove("active");
    }, 2400);
}

window.initAdminShell = initAdminShell;
window.handleAdminLogout = handleAdminLogout;
window.showAdminToast = showAdminToast;
