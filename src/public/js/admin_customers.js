document.addEventListener("DOMContentLoaded", async () => {
    const admin = await initAdminShell("customers");

    if (!admin) {
        return;
    }

    renderCustomersTable();

    const search = document.getElementById("custSearchInput");

    if (search) {
        search.addEventListener("input", renderCustomersTable);
    }

    const modal = document.getElementById("custOrdersModal");
    const c1 = document.getElementById("closeCustModal");
    const c2 = document.getElementById("closeCustModalBtn");
    const closeModal = () => modal.classList.remove("active");

    if (c1) {
        c1.addEventListener("click", closeModal);
    }
    if (c2) {
        c2.addEventListener("click", closeModal);
    }
    modal.addEventListener("click", (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });
});

function renderCustomersTable() {
    const tbody = document.getElementById("customersTableBody");
    const kw = document.getElementById("custSearchInput").value.toLowerCase().trim();

    if (!tbody) {
        return;
    }

    const orders = DataLoader.getOrders();
    const customers = DataLoader.getAccounts().filter(acc => {
        const isUser = !acc.role || acc.role === "user";
        const matchKw = !kw || acc.username.toLowerCase().includes(kw) || acc.email.toLowerCase().includes(kw);
        return isUser && matchKw;
    });

    tbody.innerHTML = "";

    if (customers.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#64748b;">Không có kết quả.</td></tr>`;
        return;
    }

    customers.forEach(c => {
        const orderCount = orders.filter(o => o.uid === c.uid).length;
        const st = c.status === "blocked" ? "blocked" : "active";
        const stLabel = st === "blocked" ? "Đã khóa" : "Hoạt động";

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td class="code-cell">${c.uid}</td>
            <td><strong>${c.username}</strong></td>
            <td>${c.email}</td>
            <td>${c.created_at || "-"}</td>
            <td>${orderCount}</td>
            <td><span class="status-badge status-${st}">${stLabel}</span></td>
            <td>
                <div class="table-actions">
                    <button type="button" class="btn btn-secondary btn-xs" onclick="viewCustomerOrders('${c.uid}', '${c.username}')">Lịch sử</button>
                    <button type="button" class="${st === "blocked" ? "btn-pay-xs" : "btn-danger-outline"} btn-xs" onclick="toggleCustomerStatus('${c.uid}')">
                        ${st === "blocked" ? "Mở khóa" : "Khóa TK"}
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function viewCustomerOrders(uid, username) {
    const listEl = document.getElementById("custOrdersList");
    const titleEl = document.getElementById("custOrdersTitle");
    const orders = DataLoader.getOrders().filter(o => o.uid === uid);

    titleEl.innerText = `Lịch sử mua hàng của ${username}`;
    listEl.innerHTML = "";

    if (orders.length === 0) {
        listEl.innerHTML = `<div style="padding:16px;text-align:center;color:#64748b;">Khách hàng này chưa có đơn hàng nào.</div>`;
    } else {
        orders.forEach(o => {
            const div = document.createElement("div");
            div.className = "detail-item-line";
            div.innerHTML = `
                <div>
                    <strong class="code-cell">${o.orderId}</strong>
                    <div style="font-size:12px;color:#64748b;">${o.createdAt} • ${o.statusLabel || o.status}</div>
                </div>
                <strong>${Number(o.totalAmount).toLocaleString("vi-VN")} đ</strong>
            `;
            listEl.appendChild(div);
        });
    }

    document.getElementById("custOrdersModal").classList.add("active");
}

function toggleCustomerStatus(uid) {
    const accounts = DataLoader.getAccounts();
    const idx = accounts.findIndex(a => a.uid === uid);

    if (idx === -1) {
        return;
    }

    const nextStatus = accounts[idx].status === "blocked" ? "active" : "blocked";
    accounts[idx].status = nextStatus;
    localStorage.setItem("ai_accounts", JSON.stringify(accounts));

    renderCustomersTable();
    showAdminToast(`<i class="fa-solid fa-circle-info" style="color:#60a5fa"></i> Đã ${nextStatus === "blocked" ? "khóa" : "mở khóa"} tài khoản ${accounts[idx].username}.`);
}

window.viewCustomerOrders = viewCustomerOrders;
window.toggleCustomerStatus = toggleCustomerStatus;
