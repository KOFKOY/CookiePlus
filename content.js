/**
 * Content Script - Cookie Plus
 * 负责访问页面的 localStorage 和 sessionStorage
 * 通过消息机制与 Popup 通信
 */

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    const { action, key, value } = message;

    try {
        switch (action) {
            // ========== localStorage 操作 ==========
            case 'getLocalStorage': {
                const data = {};
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    data[k] = localStorage.getItem(k);
                }
                sendResponse({ success: true, data });
                break;
            }
            case 'setLocalStorage': {
                localStorage.setItem(key, value);
                sendResponse({ success: true });
                break;
            }
            case 'removeLocalStorage': {
                localStorage.removeItem(key);
                sendResponse({ success: true });
                break;
            }

            // ========== sessionStorage 操作 ==========
            case 'getSessionStorage': {
                const data = {};
                for (let i = 0; i < sessionStorage.length; i++) {
                    const k = sessionStorage.key(i);
                    data[k] = sessionStorage.getItem(k);
                }
                sendResponse({ success: true, data });
                break;
            }
            case 'setSessionStorage': {
                sessionStorage.setItem(key, value);
                sendResponse({ success: true });
                break;
            }
            case 'removeSessionStorage': {
                sessionStorage.removeItem(key);
                sendResponse({ success: true });
                break;
            }

            default:
                sendResponse({ success: false, error: '未知操作' });
        }
    } catch (err) {
        sendResponse({ success: false, error: err.message });
    }

    // 返回 true 表示异步响应
    return true;
});
