<template>
  <div class="app">
    <aside class="sidebar">
      <div class="logo">
        <img :src="bearIcon" class="logo-bear" alt="轻松账" />
        <span>轻松账</span>
      </div>
      <nav class="nav">
        <router-link to="/" class="nav-item" active-class="active">
          <img :src="navMagnifier" class="nav-bear" alt="" />
          <span>概览</span>
        </router-link>
        <router-link to="/add" class="nav-item" active-class="active">
          <img :src="navWave" class="nav-bear" alt="" />
          <span>记支出</span>
        </router-link>
        <router-link to="/income" class="nav-item" active-class="active">
          <img :src="navRich" class="nav-bear" alt="" />
          <span>记收入</span>
        </router-link>
        <router-link to="/daily" class="nav-item" active-class="active">
          <img :src="navDraw" class="nav-bear" alt="" />
          <span>每日消费</span>
        </router-link>
        <router-link to="/stats" class="nav-item" active-class="active">
          <img :src="navBox" class="nav-bear" alt="" />
          <span>统计</span>
        </router-link>
        <router-link to="/budget" class="nav-item" active-class="active">
          <img :src="navStars" class="nav-bear" alt="" />
          <span>预算</span>
        </router-link>
        <router-link to="/settings" class="nav-item" active-class="active">
          <span class="nav-emoji">⚙️</span>
          <span>设置</span>
        </router-link>
      </nav>
      <div v-if="currentUser" class="user-card">
        <div class="user-info">
          <span class="user-bear">🐻</span>
          <div class="user-meta">
            <div class="user-name">{{ currentUser.nickname || currentUser.username }}</div>
            <div class="user-sub">@{{ currentUser.username }}</div>
          </div>
        </div>
        <button class="logout-btn" @click="doLogout">退出</button>
      </div>
      <div v-else class="version">v{{ version }} · 轻松熊守护中</div>
    </aside>
    <main class="main">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import bearIcon from './assets/app-icon.jpg'
import navMagnifier from './assets/bear-magnifier.jpg'
import navWave from './assets/bear-wave.jpg'
import navBox from './assets/bear-box.jpg'
import navStars from './assets/bear-stars.jpg'
import navRich from './assets/bear-rich.jpg'
import navDraw from './assets/bear-draw.jpg'

const router = useRouter()
const version = ref('0.2.0')
const currentUser = ref(null)

function loadUser() {
  try {
    const raw = localStorage.getItem('ll_user')
    currentUser.value = raw ? JSON.parse(raw) : null
  } catch { currentUser.value = null }
}

function doLogout() {
  localStorage.removeItem('ll_user_id')
  localStorage.removeItem('ll_user')
  currentUser.value = null
  router.replace('/login')
}

onMounted(async () => {
  loadUser()
  if (window.lightledgerAPI?.appVersion) {
    version.value = await window.lightledgerAPI.appVersion()
  }
  // 其他页面登录成功后会 dispatch lightledger:auth 事件
  window.addEventListener('lightledger:auth', loadUser)
})

onBeforeUnmount(() => {
  window.removeEventListener('lightledger:auth', loadUser)
})
</script>

<style scoped>
.app { display: flex; height: 100vh; background: var(--bg-page); }

.sidebar {
  width: 210px;
  background: var(--bg-sidebar);
  display: flex;
  flex-direction: column;
  padding: 28px 18px;
  gap: 18px;
  border-radius: 0 var(--radius-xl) var(--radius-xl) 0;
  box-shadow: var(--shadow-card);
}

.logo {
  display: flex; align-items: center; gap: 10px;
  padding: 0 8px 16px;
  border-bottom: 1px dashed rgba(74, 55, 40, 0.2);
  font-size: 22px; font-weight: 800;
  color: var(--text-primary);
  letter-spacing: 1px;
}
.logo-bear {
  width: 40px; height: 40px;
  border-radius: var(--radius-full);
  object-fit: cover;
  box-shadow: var(--shadow-card);
  display: inline-block;
  animation: gentleBob 3s ease-in-out infinite;
}
@keyframes gentleBob {
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(-3px); }
}

.nav { display: flex; flex-direction: column; gap: 6px; }
.nav-item {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 14px;
  border-radius: var(--radius-md);
  color: rgba(74, 55, 40, 0.75);
  text-decoration: none;
  font-size: 14.5px; font-weight: 500;
  transition: background var(--dur-fast) var(--ease),
              color var(--dur-fast) var(--ease),
              transform var(--dur-fast) var(--ease);
}
.nav-item:hover {
  background: rgba(255, 255, 255, 0.45);
  color: var(--text-primary);
  transform: translateX(3px);
}
.nav-item.active {
  background: var(--bg-card);
  color: var(--accent-hover);
  font-weight: 700;
  box-shadow: var(--shadow-card);
}

/* 熊熊导航图标：圆形 26px */
.nav-bear {
  width: 26px; height: 26px;
  border-radius: var(--radius-full);
  object-fit: cover;
  box-shadow: 0 2px 6px rgba(107, 68, 35, 0.18);
  flex-shrink: 0;
}
.nav-item.active .nav-bear {
  box-shadow: 0 2px 8px rgba(107, 68, 35, 0.32);
}

.nav-emoji {
  font-size: 20px;
  flex-shrink: 0;
}

.user-card {
  margin-top: auto;
  background: rgba(255,255,255,0.6);
  border-radius: var(--radius-md, 12px);
  padding: 10px 12px;
  display: flex; flex-direction: column; gap: 8px;
}
.user-info { display: flex; align-items: center; gap: 10px; }
.user-bear {
  font-size: 22px;
  width: 36px; height: 36px;
  background: #fff; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  box-shadow: var(--shadow-card);
}
.user-meta { flex: 1; min-width: 0; }
.user-name {
  font-size: 13px; font-weight: 700;
  color: var(--text-primary, #4A3728);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.user-sub {
  font-size: 11px;
  color: var(--text-muted, #8B7560);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.logout-btn {
  width: 100%;
  font-size: 12px; font-weight: 600;
  background: transparent;
  border: 1.5px solid var(--accent, #C0794F);
  color: var(--accent, #C0794F);
  border-radius: var(--radius-full, 999px);
  padding: 6px 0;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.logout-btn:hover {
  background: var(--accent, #C0794F); color: #fff;
}

.version {
  margin-top: auto;
  font-size: 12px;
  color: rgba(74, 55, 40, 0.5);
  padding: 0 8px;
}

.main {
  flex: 1;
  overflow-y: auto;
  padding: 32px 40px;
}
</style>
