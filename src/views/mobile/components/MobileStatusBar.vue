<template>
  <header class="status-bar" aria-label="系统状态栏">
    <slot />
        <span class="status-time">9:41</span>
        <span class="dynamic-island" aria-hidden="true"></span>
        <span class="status-indicators" aria-hidden="true">
          <svg class="status-cellular" viewBox="0 0 18 14">
            <path d="M1 13V10.5h2V13zm4 0V8h2v5zm4 0V5.5h2V13zm4 0V2h2v11z" />
          </svg>
          <svg class="status-wifi" viewBox="0 0 18 14">
            <path d="M1.5 4.5a11 11 0 0 1 15 0M4.5 7.5a6.7 6.7 0 0 1 9 0M7.5 10.5a2.4 2.4 0 0 1 3 0" />
            <circle cx="9" cy="12.2" r=".8" />
          </svg>
          <svg class="status-battery" viewBox="0 0 25 14">
            <rect x=".75" y="1.25" width="20" height="11.5" rx="3" />
            <path class="battery-level" d="M3.2 3.6h13.4v6.8H3.2z" />
            <path class="battery-cap" d="M22.3 4.7v4.6a2.4 2.4 0 0 0 0-4.6" />
          </svg>
        </span>
  </header>
</template>
