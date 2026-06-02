<script setup lang="ts">
import { ElDropdown, ElDropdownMenu, ElDropdownItem } from 'element-plus'
import { useI18n } from '@/hooks/web/useI18n'
import { useDesign } from '@/hooks/web/useDesign'
import { useUserStore } from '@/store/modules/user'

const userStore = useUserStore()

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('user-info')

const { t } = useI18n()

const loginOut = () => {
  userStore.logoutConfirm()
}
</script>

<template>
  <ElDropdown
    class="custom-hover"
    :class="prefixCls"
    trigger="click"
    popper-class="user-info-dropdown"
  >
    <div class="user-info-trigger flex items-center">
      <span class="user-info-avatar-wrap">
        <img src="@/assets/imgs/avatar.jpg" alt="" class="user-info-avatar" />
      </span>
      <span class="user-info-name <lg:hidden">{{
        userStore.getUserInfo?.userInfo?.userName
      }}</span>
    </div>
    <template #dropdown>
      <ElDropdownMenu>
        <ElDropdownItem>
          <div class="user-info-dropdown__item" @click="loginOut">{{ t('common.loginOut') }}</div>
        </ElDropdownItem>
      </ElDropdownMenu>
    </template>
  </ElDropdown>
</template>

<style scoped lang="less">
@prefix-cls: ~'@{namespace}-user-info';

.@{prefix-cls}.custom-hover {
  transition:
    background-color var(--transition-time-02),
    color var(--transition-time-02);

  &:hover {
    background-color: rgba(255, 255, 255, 0.6) !important;

    .user-info-name {
      color: #333333;
    }
  }
}

/* 顶栏用户区：头像与用户名垂直居中对齐 */
.user-info-trigger {
  display: flex;
  align-items: center;
  gap: 0;
}

.user-info-avatar-wrap {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  width: var(--tool-header-avatar-size);
  height: var(--tool-header-avatar-size);
  border-radius: 50%;
}

.user-info-avatar {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-info-name {
  display: inline-flex;
  align-items: center;
  padding-left: var(--tool-header-avatar-name-gap);
  font-family: 'Source Han Sans CN', 'Source Han Sans SC', 'Noto Sans SC', sans-serif;
  font-weight: 400;
  font-size: var(--tool-header-font-size);
  line-height: 1;
  color: #ffffff;
  white-space: nowrap;
}
</style>

<style lang="less">
/* 下拉挂到 body，需全局类名 */
.user-info-dropdown {
  .el-dropdown-menu__item {
    font-family: 'Source Han Sans CN', 'Source Han Sans SC', 'Noto Sans SC', sans-serif;
    font-size: var(--tool-header-dropdown-font-size);
    line-height: 1.5;
  }

  .user-info-dropdown__item {
    font-size: inherit;
    line-height: inherit;
  }
}
</style>
