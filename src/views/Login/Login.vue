<template>
  <div :class="prefixCls" class="relative" v-loading="loading">
    <LoginParticles />
    <div class="login-page login-page--content h-full flex flex-col overflow-hidden">
      <TransitionGroup appear tag="div" enter-active-class="animate__animated animate__fadeIn animate-delay-200">
        <div key="1" class="login-brand fixed z-10 flex items-center">
          <img class="login-brand__logo shrink-0" src="@/assets/imgs/login/logo.svg" alt="logo" />
          <span class="login-brand__title">智能选煤平台</span>
        </div>
      </TransitionGroup>
      <div class="login-page__main flex flex-1 min-h-0 items-center animate__animated animate__bounceInLeft animate-delay-300">
        <div class="login-panel">
          <h1 class="login-panel__title">账号密码登录</h1>
          <el-form
            :model="loginData"
            :rules="loginRules"
            ref="loginFormRef"
            status-icon
            class="login-panel__form"
          >
            <el-form-item prop="username" class="login-panel__field">
              <div class="login-panel__label-row">
                <Icon icon="svg-icon:orther-user" class="login-panel__icon" />
                <span class="login-panel__label">账号</span>
              </div>
              <el-input
                v-model="loginData.username"
                type="text"
                autocomplete="off"
                placeholder="请输入账号"
              />
            </el-form-item>
            <el-form-item prop="password" class="login-panel__field">
              <div class="login-panel__label-row">
                <Icon icon="svg-icon:orther-key" class="login-panel__icon" />
                <span class="login-panel__label">密码</span>
              </div>
              <el-input
                v-model="loginData.password"
                type="password"
                show-password
                autocomplete="off"
                placeholder="请输入密码"
              />
            </el-form-item>
            <el-form-item class="login-panel__remember">
              <el-checkbox v-model="loginData.remember" @change="onRememberChange">记住我</el-checkbox>
            </el-form-item>
            <el-form-item class="login-panel__submit">
              <el-button type="primary" class="login-panel__btn" @click="handleLogin()">
                登 &nbsp;&nbsp; 录
              </el-button>
            </el-form-item>
          </el-form>
        </div>
      </div>
      <div class="login-page__footer shrink-0 text-center text-white">
        技术支持：0510-85408428
      </div>
    </div>
  </div>
</template>
<script setup>
import { Icon } from '@/components/Icon'
import LoginParticles from './LoginParticles.vue'
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage ,ElCheckbox} from 'element-plus'
import { usePermissionStore } from '@/store/modules/permission'
import { useUserStore } from '@/store/modules/user'
import { useDesign } from '@/hooks/web/useDesign'
import { login, GetMenuAndJurList } from '@/api/user.js';
import { bumpJurKeysSyncGeneration, parseMenuAndJurPayload } from '@/utils/menuJur'
import { resolvePostLoginPath } from '@/utils/routerHelper'
const { getPrefixCls } = useDesign()
const { currentRoute, addRoute, push } = useRouter()
const userStore = useUserStore()
const permissionStore = usePermissionStore()
const prefixCls = getPrefixCls('login')
const loading = ref(false);
const redirect = ref('')
const loginData = ref({
  username: '',
  password: '',
  remember: userStore.getRememberMe
})

/** 从本地持久化恢复「记住我」账号 */
const restoreLoginForm = () => {
  loginData.value.remember = userStore.getRememberMe
  const saved = userStore.getLoginInfo
  if (loginData.value.remember && saved?.username) {
    loginData.value.username = saved.username
    loginData.value.password = saved.password ?? ''
  }
}

/** 登录成功后保存或清除账号信息 */
const persistLoginForm = () => {
  userStore.setRememberMe(loginData.value.remember)
  if (loginData.value.remember) {
    userStore.setLoginInfo({
      username: loginData.value.username,
      password: loginData.value.password
    })
  } else {
    userStore.setLoginInfo(undefined)
  }
}

const onRememberChange = (checked) => {
  userStore.setRememberMe(checked)
  if (!checked) {
    userStore.setLoginInfo(undefined)
  }
}

onMounted(() => {
  restoreLoginForm()
})
const loginRules = ref({
  username: [{ required: true, trigger: 'blur', message: '请输入登录用户名称' }],
  password: [{ required: true, trigger: 'blur', validator: passwordValidator }],
});
const loginFormRef = ref();
/**
 * 密码校验器
 */
function passwordValidator(rule, value, callback) {
  // console.log('---');
  if (value.length < 6) {
    callback(new Error('密码长度不可小于6位'));
  } else {
    callback();
  }
}
/**
 * 登录
 */
const handleLogin = async () => {
  // console.log('console.log(appStore);', appStore);
  await loginFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true;
      await login(loginData.value.username, loginData.value.password)
        .then((res) => {
          if (res.code === 200) {
            persistLoginForm()
            userStore.setUserInfo(res.data)
            userStore.setToken(res.data.accessToken)
            bumpJurKeysSyncGeneration()
            GetMenuAndJurList().then((res) => {
              const { menus, jurKeys } = parseMenuAndJurPayload(res)
              userStore.setJurKeys(jurKeys)
              userStore.setRoleRouters(menus ?? [])
              permissionStore.generateRoutes('server', menus ?? [])
              // permissionStore.generateRoutes('static')
                .then(() => {
                  permissionStore.getAddRouters.forEach((route) => {
                    addRoute(route) // 动态添加可访问路由表
                  })
                  permissionStore.setIsAddRouters(true)
                  push({ path: redirect.value || '/dashboard/workplace' })
                })
            })
          } else {
            ElMessage.error(res.data.msg);
            loading.value = false;
          }
        })
        .catch((error) => {
          ElMessage.error('登录失败');
          console.error('login', error);
        })
        .finally(() => {
          loading.value = false;
        });
    } else {
      ElMessage.error('请输入账号和密码');
    }
  });
}


watch(
  () => currentRoute.value,
  (route) => {
    redirect.value = route?.query?.redirect
  },
  {
    immediate: true
  }
)
</script>

<style lang="less" scoped>
@prefix-cls: ~'@{namespace}-login';

.@{prefix-cls} {
  font-family: 'Source Han Sans CN', 'Source Han Sans SC', 'Noto Sans SC', sans-serif;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background-color: #e8f1fe;
  background-image: url('@/assets/imgs/login/background.jpg');
  background-repeat: no-repeat;
  /* 右对齐 + cover：宽屏下铺满视口，避免 contain 在右侧留白 */
  background-position: right center;
  background-size: cover;
}

.login-page--content {
  position: relative;
  z-index: 1;
}

.login-page,
.login-page :deep(.el-input__inner),
.login-page :deep(.el-button),
.login-page :deep(.el-checkbox__label) {
  font-family: inherit;
}

.login-brand {
  top: var(--login-brand-top);
  left: var(--login-brand-left);
  gap: var(--login-brand-icon-title-gap);
}

.login-brand__logo {
  width: var(--login-brand-logo-size);
  height: var(--login-brand-logo-size);
  object-fit: contain;
}

.login-brand__title {
  font-size: var(--login-brand-font-size);
  line-height: 1.2;
  white-space: nowrap;
  font-weight: 600;
  color: #fff;
}

.login-page__main {
  justify-content: flex-end;
  padding-right: var(--login-panel-offset-right);
}

.login-panel {
  box-sizing: border-box;
  width: var(--login-panel-width);
  padding: var(--login-panel-padding);
  background: #ffffffbe;
  border-radius: var(--login-panel-radius);
  box-shadow: 0 3px 6px 1px #e4e4e4;
}

.login-panel__title {
  margin: 0 5%;
  color: #0f70e7;
  font-size: var(--login-panel-title-font-size);
  line-height: var(--login-panel-title-line-height);
  text-align: left;
}

.login-panel__form {
  margin: 0 5%;
  font-size: var(--login-panel-form-font-size);
}

.login-panel__field :deep(.el-form-item__content) {
  flex-direction: column;
  align-items: stretch;
}

.login-panel__field :deep(.el-input__wrapper) {
  min-height: var(--login-panel-input-height);
  height: var(--login-panel-input-height);
  padding: 0 calc(12 * 100vw / var(--design-w));
  border-radius: var(--login-panel-input-radius);
  box-shadow: 0 0 0 1px #dcdfe6 inset;
}

.login-panel__field :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px var(--el-color-primary) inset;
}

.login-panel__field :deep(.el-input__inner) {
  height: 100%;
  font-size: var(--login-panel-form-font-size);
  line-height: 1.4;
}

.login-panel__label-row {
  display: flex;
  align-items: center;
  gap: calc(10 * 100vw / var(--design-w));
  margin-bottom: calc(8 * 100vh / var(--design-h));
  font-size: var(--login-panel-label-font-size);
  font-weight: 600;
  line-height: 1.2;
  color: #5e5e5e;

  :deep(.login-panel__icon) {
    font-size: var(--login-panel-label-font-size);
    color: #0f70e7;
  }
}

.login-panel__remember :deep(.el-checkbox) {
  height: auto;
  align-items: center;
}

.login-panel__remember :deep(.el-checkbox__input) {
  line-height: 1;
}

.login-panel__remember :deep(.el-checkbox__label) {
  font-size: var(--login-panel-remember-font-size);
  line-height: 1.4;
  color: #5e5e5e !important;
}

.login-panel__remember :deep(.el-checkbox__inner) {
  border-color: #5e5e5e !important;
  width: var(--login-panel-checkbox-size);
  height: var(--login-panel-checkbox-size);

  &::after {
    width: calc(3 * 100vw / var(--design-w));
    height: calc(7 * 100vw / var(--design-w));
    left: 50%;
    top: 50%;
    transform: translate(-50%, -60%) rotate(45deg) scaleY(0);
    transform-origin: center center;
  }
}

.login-panel__remember :deep(.el-checkbox__input.is-checked .el-checkbox__inner::after) {
  transform: translate(-50%, -60%) rotate(45deg) scaleY(1);
}

.login-panel__submit {
  margin-top: var(--login-panel-submit-margin-top);
}

.login-panel__submit :deep(.el-form-item__content) {
  justify-content: center;
}

.login-panel__btn {
  width: 100%;
  height: var(--login-panel-btn-height) !important;
  min-height: var(--login-panel-btn-height);
  padding: 0;
  font-size: var(--login-panel-btn-font-size);
  line-height: var(--login-panel-btn-height);
  border: none !important;
  border-radius: var(--login-panel-input-radius);
  background: linear-gradient(180deg, #016be2 0%, #0a98f9 100%) !important;
  color: #fff !important;
  box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w))
    rgb(1 107 226 / 35%);

  &:hover,
  &:focus,
  &:active {
    background: linear-gradient(180deg, #0156c8 0%, #0988e5 100%) !important;
    border-color: transparent !important;
    color: #fff !important;
  }
}

.login-page__footer {
  font-size: var(--login-footer-font-size);
  line-height: var(--login-footer-line-height);
  opacity: 0.6;
}
</style>