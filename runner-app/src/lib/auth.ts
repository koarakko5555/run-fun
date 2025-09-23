// シンプル認証システム（ローカルストレージベース）

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  createdAt: string;
}

const STORAGE_KEY = 'run-fun-user';
const USERS_KEY = 'run-fun-users';

// ローカルストレージが利用可能かチェック
const isLocalStorageAvailable = (): boolean => {
  try {
    return typeof window !== 'undefined' && window.localStorage !== undefined;
  } catch {
    return false;
  }
};

// ローカルストレージからユーザー一覧を取得
const getStoredUsers = (): Record<string, AuthUser> => {
  if (!isLocalStorageAvailable()) return {};
  
  try {
    const users = localStorage.getItem(USERS_KEY);
    return users ? JSON.parse(users) : {};
  } catch {
    return {};
  }
};

// ユーザー一覧をローカルストレージに保存
const setStoredUsers = (users: Record<string, AuthUser>) => {
  if (!isLocalStorageAvailable()) return;
  
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch (error) {
    console.error('Failed to store users:', error);
  }
};

// 現在のユーザーを取得
export const getCurrentUser = (): AuthUser | null => {
  if (!isLocalStorageAvailable()) return null;
  
  try {
    const user = localStorage.getItem(STORAGE_KEY);
    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
};

// ユーザーをローカルストレージに保存
const setCurrentUser = (user: AuthUser | null) => {
  if (!isLocalStorageAvailable()) return;
  
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch (error) {
    console.error('Failed to store user:', error);
  }
};

// サインアップ
export const signUp = async (username: string, password: string, displayName: string): Promise<AuthUser> => {
  return new Promise((resolve, reject) => {
    // 入力バリデーション
    if (!username || !password || !displayName) {
      reject(new Error('すべての項目を入力してください'));
      return;
    }

    if (username.length < 3) {
      reject(new Error('ユーザー名は3文字以上で入力してください'));
      return;
    }

    if (password.length < 6) {
      reject(new Error('パスワードは6文字以上で入力してください'));
      return;
    }

    // ユーザー名の形式チェック（英数字とアンダースコアのみ）
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      reject(new Error('ユーザー名は英数字とアンダースコア(_)のみ使用できます'));
      return;
    }

    // 既存ユーザーチェック
    const users = getStoredUsers();
    if (users[username]) {
      reject(new Error('このユーザー名は既に使用されています'));
      return;
    }

    // 新規ユーザー作成
    const newUser: AuthUser = {
      id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      username,
      displayName,
      createdAt: new Date().toISOString(),
    };

    // ユーザー一覧に追加
    users[username] = newUser;
    setStoredUsers(users);

    // 現在のユーザーとして設定
    setCurrentUser(newUser);

    resolve(newUser);
  });
};

// ログイン
export const signIn = async (username: string, password: string): Promise<AuthUser> => {
  return new Promise((resolve, reject) => {
    // 入力バリデーション
    if (!username || !password) {
      reject(new Error('ユーザー名とパスワードを入力してください'));
      return;
    }

    // ユーザー検索
    const users = getStoredUsers();
    const user = users[username];

    if (!user) {
      reject(new Error('ユーザーが見つかりません'));
      return;
    }

    // 現在のユーザーとして設定
    setCurrentUser(user);

    resolve(user);
  });
};

// ログアウト
export const logOut = async (): Promise<void> => {
  return new Promise((resolve) => {
    setCurrentUser(null);
    resolve();
  });
};

// アカウント削除
export const deleteAccount = async (): Promise<void> => {
  return new Promise((resolve, reject) => {
    const currentUser = getCurrentUser();
    if (!currentUser) {
      reject(new Error('ログインが必要です'));
      return;
    }

    // ユーザー一覧から削除
    const users = getStoredUsers();
    delete users[currentUser.username];
    setStoredUsers(users);

    // 現在のユーザーをクリア
    setCurrentUser(null);

    resolve();
  });
};

// 認証状態の監視（シンプル版）
export const onAuthStateChange = (callback: (user: AuthUser | null) => void) => {
  // 初回呼び出し
  callback(getCurrentUser());

  if (!isLocalStorageAvailable()) {
    return () => {}; // cleanup function
  }

  // ストレージ変更の監視
  const handleStorageChange = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      callback(getCurrentUser());
    }
  };

  window.addEventListener('storage', handleStorageChange);

  // クリーンアップ関数を返す
  return () => {
    window.removeEventListener('storage', handleStorageChange);
  };
};

// IDトークン取得（シンプル版）
export const getIdToken = async (): Promise<string | null> => {
  const user = getCurrentUser();
  return user ? `simple_token_${user.id}` : null;
};