let currentSessionAdmin = null;

document.addEventListener("DOMContentLoaded", async () => {
    currentSessionAdmin = await initAdminShell("staff");

    if (!currentSessionAdmin) {
        return;
    }

    renderStaffTable();
    setupStaffModal();
});

function renderStaffTable() {
    const tbody = document.getElementById("staffTableBody");

    if (!tbody) {
        return;
    }

    const list = DataLoader.getAccounts().filter(a => a.role === "admin" || a.role === "staff");
    tbody.innerHTML = "";

    list.forEach(s => {
        const st = s.status === "blocked" ? "blocked" : "active";
        const stLabel = st === "blocked" ? "Đã khóa" : "Hoạt động";
        const roleLabel = s.role === "admin" ? "Quản trị viên" : "Nhân viên";
        const isSelf = currentSessionAdmin && s.uid === currentSessionAdmin.uid;

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td class="code-cell">${s.uid}</td>
            <td><strong>${s.username}</strong></td>
            <td>${s.email}</td>
            <td>${roleLabel}</td>
            <td><span class="status-badge status-${st}">${stLabel}</span></td>
            <td>
                <div class="table-actions">
                    ${!isSelf ? `
                        <button type="button" class="btn btn-secondary btn-xs" onclick="toggleStaffRole('${s.uid}')">Đổi quyền</button>
                        <button type="button" class="${st === "blocked" ? "btn-pay-xs" : "btn-danger-outline"} btn-xs" onclick="toggleStaffBlock('${s.uid}')">
                            ${st === "blocked" ? "Mở khóa" : "Khóa"}
                        </button>
                        <button type="button" class="btn-danger-outline btn-xs" onclick="deleteStaff('${s.uid}')">Xóa</button>
                    ` : `<span style="font-size:12px;color:#64748b;">Đang đăng nhập</span>`}
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function toggleStaffRole(uid) {
    const accounts = DataLoader.getAccounts();
    const idx = accounts.findIndex(a => a.uid === uid);

    if (idx === -1) {
        return;
    }

    accounts[idx].role = accounts[idx].role === "admin" ? "staff" : "admin";
    localStorage.setItem("ai_accounts", JSON.stringify(accounts));
    renderStaffTable();
    showAdminToast(`<i class="fa-solid fa-circle-check" style="color:#4ade80"></i> Đã cập nhật vai trò cho ${accounts[idx].username}.`);
}

function toggleStaffBlock(uid) {
    const accounts = DataLoader.getAccounts();
    const idx = accounts.findIndex(a => a.uid === uid);

    if (idx === -1) {
        return;
    }

    accounts[idx].status = accounts[idx].status === "blocked" ? "active" : "blocked";
    localStorage.setItem("ai_accounts", JSON.stringify(accounts));
    renderStaffTable();
    showAdminToast(`<i class="fa-solid fa-circle-info" style="color:#60a5fa"></i> Đã cập nhật trạng thái ${accounts[idx].username}.`);
}

function deleteStaff(uid) {
    const accounts = DataLoader.getAccounts().filter(a => a.uid !== uid);
    localStorage.setItem("ai_accounts", JSON.stringify(accounts));
    renderStaffTable();
    showAdminToast(`<i class="fa-solid fa-circle-info" style="color:#60a5fa"></i> Đã xóa tài khoản nhân viên.`);
}

function setupStaffModal() {
    const modal = document.getElementById("staffModal");
    const openBtn = document.getElementById("openStaffModalBtn");
    const closeBtn = document.getElementById("closeStaffModal");
    const cancelBtn = document.getElementById("cancelStaffModal");
    const form = document.getElementById("staffForm");

    const closeModal = () => {
        modal.classList.remove("active");
        form.reset();
    };

    if (openBtn) {
        openBtn.addEventListener("click", () => modal.classList.add("active"));
    }
    if (closeBtn) {
        closeBtn.addEventListener("click", closeModal);
    }
    if (cancelBtn) {
        cancelBtn.addEventListener("click", closeModal);
    }
    modal.addEventListener("click", (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });

    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const username = document.getElementById("stUsername").value.trim();
        const email = document.getElementById("stEmail").value.trim();
        const password = document.getElementById("stPassword").value;
        const role = document.getElementById("stRole").value;

        if (username.length < 3 || !email || password.length < 6) {
            showAdminToast(`<i class="fa-solid fa-triangle-exclamation" style="color:#facc15"></i> Vui lòng nhập username (>=3 ký tự), email và mật khẩu (>=6 ký tự).`);
            return;
        }

        const accounts = DataLoader.getAccounts();
        const exists = accounts.some(a => a.username.toLowerCase() === username.toLowerCase() || a.email.toLowerCase() === email.toLowerCase());

        if (exists) {
            showAdminToast(`<i class="fa-solid fa-triangle-exclamation" style="color:#facc15"></i> Username hoặc Email này đã được sử dụng.`);
            return;
        }

        const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);
        accounts.push({
            uid: `usr${Date.now().toString().slice(-4)}`,
            username,
            email,
            password,
            role,
            status: "active",
            created_at: nowStr,
            updated_at: nowStr
        });
        localStorage.setItem("ai_accounts", JSON.stringify(accounts));

        closeModal();
        renderStaffTable();
        showAdminToast(`<i class="fa-solid fa-circle-check" style="color:#4ade80"></i> Đã tạo tài khoản ${username}.`);
    });
}

window.toggleStaffRole = toggleStaffRole;
window.toggleStaffBlock = toggleStaffBlock;
window.deleteStaff = deleteStaff;
