/**
 * Cookie Plus - 主逻辑
 * 管理 Cookie、localStorage、sessionStorage 的查看/编辑/复制/删除
 */

// ========== 全局状态 ==========
let currentTab = 'cookie';  // 当前激活的 Tab
let currentUrl = '';         // 当前页面 URL
let currentDomain = '';      // 当前域名
let currentTabId = null;     // 当前标签页 ID
let editingItem = null;      // 正在编辑的项目 { key, value, isNew }

// ========== DOM 元素引用 ==========
const domainEl = document.getElementById('current-domain');
const itemCountEl = document.getElementById('item-count');
const dataBody = document.getElementById('data-body');
const emptyState = document.getElementById('empty-state');
const loadingState = document.getElementById('loading-state');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');

// 编辑对话框
const editOverlay = document.getElementById('edit-dialog-overlay');
const editKeyInput = document.getElementById('edit-key');
const editValueInput = document.getElementById('edit-value');
const btnSave = document.getElementById('btn-save');
const btnCancel = document.getElementById('btn-cancel');

// 删除对话框
const deleteOverlay = document.getElementById('delete-dialog-overlay');
const deleteKeyName = document.getElementById('delete-key-name');
const btnDeleteConfirm = document.getElementById('btn-delete-confirm');
const btnDeleteCancel = document.getElementById('btn-delete-cancel');

// ========== 初始化 ==========
document.addEventListener('DOMContentLoaded', init);

async function init() {
    // 获取当前标签页信息
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
        currentTabId = tab.id;
        currentUrl = tab.url;
        try {
            const urlObj = new URL(tab.url);
            currentDomain = urlObj.hostname;
            domainEl.textContent = currentDomain;
        } catch (e) {
            currentDomain = '';
            domainEl.textContent = '无法获取域名';
        }
    }

    // 绑定事件
    bindTabEvents();
    bindDialogEvents();
    document.getElementById('btn-refresh').addEventListener('click', loadData);

    // 加载数据
    loadData();
}

// ========== Tab 切换 ==========
function bindTabEvents() {
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => {
            // 移除所有激活状态
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            // 设置当前 Tab
            tab.classList.add('active');
            currentTab = tab.dataset.tab;
            loadData();
        });
    });
}

// ========== 数据加载 ==========
async function loadData() {
    showLoading(true);
    hideEmpty();

    try {
        switch (currentTab) {
            case 'cookie':
                await loadCookies();
                break;
            case 'localStorage':
                await loadStorage('getLocalStorage');
                break;
            case 'sessionStorage':
                await loadStorage('getSessionStorage');
                break;
        }
    } catch (err) {
        console.error('加载数据失败:', err);
        showEmpty();
    } finally {
        showLoading(false);
    }
}

// ========== Cookie 操作 ==========
async function loadCookies() {
    if (!currentUrl || !currentUrl.startsWith('http')) {
        showEmpty();
        updateCount(0);
        return;
    }

    const cookies = await chrome.cookies.getAll({ url: currentUrl });
    updateCount(cookies.length);

    if (cookies.length === 0) {
        showEmpty();
        return;
    }

    renderTable(cookies.map(c => ({
        key: c.name,
        value: c.value,
        // 保存完整 Cookie 信息用于编辑
        _raw: c
    })));
}

async function setCookie(name, value, rawCookie) {
    // 构建 Cookie 设置参数
    const details = {
        url: currentUrl,
        name: name,
        value: value,
    };

    // 保留原始 Cookie 的属性
    if (rawCookie) {
        if (rawCookie.domain) details.domain = rawCookie.domain;
        if (rawCookie.path) details.path = rawCookie.path;
        details.secure = rawCookie.secure || false;
        details.httpOnly = rawCookie.httpOnly || false;
        if (rawCookie.sameSite) details.sameSite = rawCookie.sameSite;
        if (rawCookie.expirationDate) details.expirationDate = rawCookie.expirationDate;
    }

    await chrome.cookies.set(details);
}

async function deleteCookie(name) {
    await chrome.cookies.remove({
        url: currentUrl,
        name: name
    });
}

// ========== Storage 操作（通过 Content Script）==========
async function loadStorage(action) {
    if (!currentTabId) {
        showEmpty();
        updateCount(0);
        return;
    }

    try {
        const response = await chrome.tabs.sendMessage(currentTabId, { action });

        if (response && response.success) {
            const entries = Object.entries(response.data);
            updateCount(entries.length);

            if (entries.length === 0) {
                showEmpty();
                return;
            }

            renderTable(entries.map(([key, value]) => ({ key, value })));
        } else {
            showEmpty();
            updateCount(0);
        }
    } catch (err) {
        // Content Script 可能未注入（如 chrome:// 页面）
        console.warn('无法与 Content Script 通信:', err.message);
        showEmpty();
        updateCount(0);
    }
}

async function setStorageItem(key, value) {
    const action = currentTab === 'localStorage' ? 'setLocalStorage' : 'setSessionStorage';
    await chrome.tabs.sendMessage(currentTabId, { action, key, value });
}

async function removeStorageItem(key) {
    const action = currentTab === 'localStorage' ? 'removeLocalStorage' : 'removeSessionStorage';
    await chrome.tabs.sendMessage(currentTabId, { action, key });
}

// SVG 图标常量
const ICONS = {
    edit: '<svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>',
    delete: '<svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>'
};

// ========== 表格渲染 ==========
function renderTable(items) {
    dataBody.innerHTML = '';

    items.forEach((item, index) => {
        const tr = document.createElement('tr');
        // 行入场动画延迟
        tr.style.animationDelay = `${index * 30}ms`;

        tr.innerHTML = `
      <td>
        <div class="cell-name" title="${escapeHtml(item.key)}">${escapeHtml(item.key)}</div>
      </td>
      <td>
        <div class="cell-value" title="${escapeHtml(item.value)}">${escapeHtml(item.value)}</div>
      </td>
      <td>
        <div class="action-btns">
          <button class="action-btn btn-edit" title="编辑" data-key="${escapeAttr(item.key)}">
            ${ICONS.edit}
          </button>
          <button class="action-btn btn-copy" title="复制" data-key="${escapeAttr(item.key)}" data-value="${escapeAttr(item.value)}">
            ${ICONS.copy}
          </button>
          <button class="action-btn btn-delete" title="删除" data-key="${escapeAttr(item.key)}">
            ${ICONS.delete}
          </button>
        </div>
      </td>
    `;

        // 保存原始 Cookie 数据到行元素
        if (item._raw) {
            tr.dataset.rawCookie = JSON.stringify(item._raw);
        }

        dataBody.appendChild(tr);
    });

    // 绑定操作按钮事件
    bindActionEvents();
}

// ========== 操作按钮事件 ==========
function bindActionEvents() {
    // 编辑按钮
    dataBody.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const key = btn.dataset.key;
            const tr = btn.closest('tr');
            const value = tr.querySelector('.cell-value').getAttribute('title');
            const rawCookie = tr.dataset.rawCookie ? JSON.parse(tr.dataset.rawCookie) : null;

            editingItem = { key, value, rawCookie };
            openEditDialog(key, value);
        });
    });

    // 复制按钮
    dataBody.querySelectorAll('.btn-copy').forEach(btn => {
        btn.addEventListener('click', () => {
            const key = btn.dataset.key;
            const value = btn.dataset.value;
            const text = `${key}=${value}`;
            copyToClipboard(text);
        });
    });

    // 删除按钮
    dataBody.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', () => {
            const key = btn.dataset.key;
            openDeleteDialog(key);
        });
    });
}

// ========== 编辑对话框 ==========
function bindDialogEvents() {
    // 编辑对话框
    btnSave.addEventListener('click', handleSave);
    btnCancel.addEventListener('click', closeEditDialog);
    editOverlay.addEventListener('click', (e) => {
        if (e.target === editOverlay) closeEditDialog();
    });

    // 删除对话框
    btnDeleteConfirm.addEventListener('click', handleDelete);
    btnDeleteCancel.addEventListener('click', closeDeleteDialog);
    deleteOverlay.addEventListener('click', (e) => {
        if (e.target === deleteOverlay) closeDeleteDialog();
    });
}

function openEditDialog(key, value) {
    editKeyInput.value = key;
    editValueInput.value = value;
    // Cookie 的名称不允许修改（会导致创建新 Cookie）
    editKeyInput.readOnly = (currentTab === 'cookie');
    editOverlay.style.display = 'flex';
    editValueInput.focus();
}

function closeEditDialog() {
    editOverlay.style.display = 'none';
    editingItem = null;
}

async function handleSave() {
    const newKey = editKeyInput.value.trim();
    const newValue = editValueInput.value;

    if (!newKey) {
        showToast('名称不能为空');
        return;
    }

    try {
        if (currentTab === 'cookie') {
            await setCookie(newKey, newValue, editingItem?.rawCookie);
        } else {
            // 如果 key 改变了，先删除旧的
            if (editingItem && editingItem.key !== newKey) {
                await removeStorageItem(editingItem.key);
            }
            await setStorageItem(newKey, newValue);
        }

        closeEditDialog();
        showToast('保存成功');
        loadData();
    } catch (err) {
        showToast('保存失败: ' + err.message);
    }
}

// ========== 删除对话框 ==========
let deletingKey = null;

function openDeleteDialog(key) {
    deletingKey = key;
    deleteKeyName.textContent = key;
    deleteOverlay.style.display = 'flex';
}

function closeDeleteDialog() {
    deleteOverlay.style.display = 'none';
    deletingKey = null;
}

async function handleDelete() {
    if (!deletingKey) return;

    try {
        if (currentTab === 'cookie') {
            await deleteCookie(deletingKey);
        } else {
            await removeStorageItem(deletingKey);
        }

        closeDeleteDialog();
        showToast('删除成功');
        loadData();
    } catch (err) {
        showToast('删除失败: ' + err.message);
    }
}

// ========== 工具函数 ==========

/** 显示/隐藏加载状态 */
function showLoading(show) {
    loadingState.style.display = show ? 'flex' : 'none';
    if (show) {
        dataBody.innerHTML = '';
        emptyState.style.display = 'none';
    }
}

/** 显示空状态 */
function showEmpty() {
    emptyState.style.display = 'flex';
    dataBody.innerHTML = '';
}

/** 隐藏空状态 */
function hideEmpty() {
    emptyState.style.display = 'none';
}

/** 更新数据条数 */
function updateCount(count) {
    itemCountEl.textContent = `${count} 项`;
}

/** 显示 Toast 提示 */
function showToast(message) {
    toastMessage.textContent = message;
    toast.style.display = 'flex';
    // 重新触发动画
    toast.style.animation = 'none';
    toast.offsetHeight; // 强制回流
    toast.style.animation = '';

    // 2秒后自动隐藏
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
        toast.style.display = 'none';
    }, 2000);
}

/** 复制文本到剪贴板 */
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        showToast('已复制到剪贴板');
    } catch (err) {
        // 降级方案：使用 textarea
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast('已复制到剪贴板');
    }
}

/** HTML 转义（防 XSS） */
function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/** 属性值转义 */
function escapeAttr(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}
