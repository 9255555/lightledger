import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  { path: '/login', component: () => import('../views/Login.vue'), meta: { noAuth: true } },
  { path: '/register', component: () => import('../views/Register.vue'), meta: { noAuth: true } },
  { path: '/', component: () => import('../views/Dashboard.vue') },
  { path: '/add', component: () => import('../views/AddExpense.vue') },
  { path: '/income', component: () => import('../views/AddIncome.vue') },
  { path: '/daily', component: () => import('../views/DailyDetail.vue') },
  { path: '/stats', component: () => import('../views/Statistics.vue') },
  { path: '/budget', component: () => import('../views/Budget.vue') },
  { path: '/settings', component: () => import('../views/Settings.vue') }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

// 全局守卫：没登录强制跳 /login
router.beforeEach((to, _from, next) => {
  if (to.meta.noAuth) return next()
  const uid = localStorage.getItem('ll_user_id')
  if (!uid) return next({ path: '/login', query: { redirect: to.fullPath } })
  next()
})

export default router
