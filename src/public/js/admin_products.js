document.addEventListener("DOMContentLoaded", async () => {
    const admin = await initAdminShell("products");

    if (!admin) {
        return;
    }

    renderServicesTable();
    setupServiceFilters();
    setupServiceModal();
});

function renderServicesTable() {
    const tbody = document.getElementById("adminServicesBody");

    if (!tbody) {
        return;
    }

    const catVal = document.getElementById("adminCatFilter").value;
    const typeVal = document.getElementById("adminTypeFilter").value;
    const kw = document.getElementById("adminServiceSearch").value.toLowerCase().trim();

    const list = DataLoader.getServices().filter(s => {
        const mCat = catVal === "ALL" || s.category === catVal;
        const mType = typeVal === "ALL" || s.productType === typeVal;
        const mKw = !kw || s.serviceName.toLowerCase().includes(kw) || s.serviceId.toLowerCase().includes(kw);
        return mCat && mType && mKw;
    });

    tbody.innerHTML = "";

    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#64748b;">Không tìm thấy dịch vụ phù hợp.</td></tr>`;
        return;
    }

    list.forEach(s => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td class="code-cell">${s.serviceId}</td>
            <td><strong>${s.serviceName}</strong></td>
            <td>${s.categoryLabel}</td>
            <td>${s.productTypeLabel || "Tài khoản cấp sẵn"}</td>
            <td>${s.planDuration}</td>
            <td class="amount-cell">${Number(s.price).toLocaleString("vi-VN")} đ</td>
            <td>
                <div class="table-actions">
                    <button type="button" class="btn btn-secondary btn-xs" onclick="openEditService('${s.serviceId}')">Sửa</button>
                    <button type="button" class="btn-danger-outline btn-xs" onclick="deleteService('${s.serviceId}')">Xóa</button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function setupServiceFilters() {
    ["adminCatFilter", "adminTypeFilter"].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener("change", renderServicesTable);
        }
    });

    const search = document.getElementById("adminServiceSearch");

    if (search) {
        search.addEventListener("input", renderServicesTable);
    }
}

function setupServiceModal() {
    const modal = document.getElementById("serviceFormModal");
    const openBtn = document.getElementById("openAddServiceBtn");
    const closeBtn = document.getElementById("closeServiceModal");
    const cancelBtn = document.getElementById("cancelServiceModal");
    const form = document.getElementById("serviceForm");

    const closeModal = () => {
        modal.classList.remove("active");
        form.reset();
        document.getElementById("editServiceId").value = "";
    };

    if (openBtn) {
        openBtn.addEventListener("click", () => {
            document.getElementById("serviceModalTitle").innerText = "Thêm dịch vụ AI mới";
            document.getElementById("editServiceId").value = "";
            form.reset();
            modal.classList.add("active");
        });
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

        const editId = document.getElementById("editServiceId").value;
        const name = document.getElementById("svcName").value.trim();
        const cat = document.getElementById("svcCategory").value;
        const type = document.getElementById("svcType").value;
        const price = Number(document.getElementById("svcPrice").value);
        const duration = document.getElementById("svcDuration").value.trim();
        const endpoint = document.getElementById("svcEndpoint").value.trim();
        const thumb = document.getElementById("svcThumb").value.trim();
        const desc = document.getElementById("svcDesc").value.trim();
        const detail = document.getElementById("svcDetail").value.trim();

        if (!name || isNaN(price) || price <= 0 || !duration || !desc) {
            showAdminToast(`<i class="fa-solid fa-triangle-exclamation" style="color:#facc15"></i> Vui lòng nhập đầy đủ tên gói, giá hợp lệ (>0), thời hạn và mô tả.`);
            return;
        }

        const catLabels = { TEXT: "Tạo văn bản", IMAGE: "Tạo ảnh & Video", CODE: "Lập trình & Code" };
        const typeLabels = { PRE_ACCOUNT: "Tài khoản cấp sẵn", UPGRADE_OWN: "Nâng cấp chính chủ", API_KEY: "API Key" };
        const services = DataLoader.getServices();

        if (editId) {
            const idx = services.findIndex(s => s.serviceId === editId);
            if (idx !== -1) {
                services[idx] = {
                    ...services[idx],
                    serviceName: name,
                    category: cat,
                    categoryLabel: catLabels[cat] || cat,
                    productType: type,
                    productTypeLabel: typeLabels[type] || type,
                    price,
                    planDuration: duration,
                    apiEndpoint: endpoint,
                    thumbnailUrl: thumb || services[idx].thumbnailUrl,
                    description: desc,
                    detailedInfo: detail
                };
            }
            showAdminToast(`<i class="fa-solid fa-circle-check" style="color:#4ade80"></i> Đã cập nhật dịch vụ "${name}".`);
        } else {
            const newId = `SRV_${Date.now().toString().slice(-5)}`;
            services.unshift({
                serviceId: newId,
                serviceName: name,
                category: cat,
                categoryLabel: catLabels[cat] || cat,
                productType: type,
                productTypeLabel: typeLabels[type] || type,
                thumbnailUrl: thumb || "https://images.unsplash.com/photo-1677442136019-21780efad99a?w=600&auto=format&fit=crop&q=80",
                iconClass: type === "API_KEY" ? "fa-solid fa-key" : "fa-solid fa-cube",
                iconColor: "#2563eb",
                iconBg: "#eff6ff",
                description: desc,
                price,
                planDuration: duration,
                apiEndpoint: endpoint,
                detailedInfo: detail || "Bảo hành 1 đổi 1 suốt thời hạn sử dụng."
            });
            showAdminToast(`<i class="fa-solid fa-circle-check" style="color:#4ade80"></i> Đã thêm dịch vụ "${name}".`);
        }

        localStorage.setItem("ai_services", JSON.stringify(services));
        closeModal();
        renderServicesTable();
    });
}

function openEditService(serviceId) {
    const svc = DataLoader.getServiceById(serviceId);

    if (!svc) {
        return;
    }

    document.getElementById("serviceModalTitle").innerText = `Chỉnh sửa: ${svc.serviceName}`;
    document.getElementById("editServiceId").value = svc.serviceId;
    document.getElementById("svcName").value = svc.serviceName;
    document.getElementById("svcCategory").value = svc.category;
    document.getElementById("svcType").value = svc.productType || "PRE_ACCOUNT";
    document.getElementById("svcPrice").value = svc.price;
    document.getElementById("svcDuration").value = svc.planDuration;
    document.getElementById("svcEndpoint").value = svc.apiEndpoint || "";
    document.getElementById("svcThumb").value = svc.thumbnailUrl || "";
    document.getElementById("svcDesc").value = svc.description || "";
    document.getElementById("svcDetail").value = svc.detailedInfo || "";

    document.getElementById("serviceFormModal").classList.add("active");
}

function deleteService(serviceId) {
    const services = DataLoader.getServices().filter(s => s.serviceId !== serviceId);
    localStorage.setItem("ai_services", JSON.stringify(services));
    renderServicesTable();
    showAdminToast(`<i class="fa-solid fa-circle-info" style="color:#60a5fa"></i> Đã xóa dịch vụ ${serviceId}.`);
}

window.openEditService = openEditService;
window.deleteService = deleteService;
