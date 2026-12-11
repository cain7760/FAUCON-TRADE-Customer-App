<script setup>
import falconArtwork from '../../../assets/login/logo-city-composite-dim.png'
</script>

<template>
  <div class="mobile-login-falcon" aria-hidden="true">
            <div class="login-brand-scene" aria-hidden="true">
              <img class="login-brand-art login-brand-base" :src="falconArtwork" alt="" width="1122" height="1402" fetchpriority="high" />
              <div class="login-falcon">
                <div class="login-falcon-motion">
                  <img class="login-brand-art" :src="falconArtwork" alt="" width="1122" height="1402" />
                  <div class="login-brand-shimmer">
                    <img class="login-brand-art" :src="falconArtwork" alt="" width="1122" height="1402" />
                  </div>
                  <div class="login-falcon-eye"></div>
                </div>
              </div>
              <div class="login-brand-city"><img class="login-brand-art" :src="falconArtwork" alt="" width="1122" height="1402" /></div>
              <div class="login-brand-stars"></div>
              <div class="login-brand-water">
                <img class="login-brand-art" :src="falconArtwork" alt="" width="1122" height="1402" />
              </div>
            </div>
  </div>
</template>

<style scoped>
/* The complete PC scene stays intact; only its width adapts to the mobile form. */
.mobile-login-falcon { width: calc(100% + 56px); margin: 0 -28px 0; pointer-events: none; }
.login-brand-scene { position: relative; isolation: isolate; transform: translateY(-48px); }
.login-brand-art { display: block; width: 100%; height: auto; filter: contrast(.88) brightness(1.06); }
/* 城市与游隼分层定位，避免调整建筑时带动登录面板。 */
.login-brand-base { mask-image: linear-gradient(#000 70.6%, transparent 71.8%); }
.login-brand-city { position: absolute; inset: 0; translate: 0 -24px; mix-blend-mode: lighten; mask-image: linear-gradient(transparent 70.6%, #000 71.8%); }
.login-brand-stars {
  position: absolute;
  inset: 0;
  --star: rgb(198 215 232 / 35%);
  --star-faint: rgb(198 215 232 / 22%);
  background:
    radial-gradient(circle at 9% 72%, var(--star-faint) .5px, transparent 1.3px),
    radial-gradient(circle at 17% 75%, var(--star) .65px, transparent 1.35px),
    radial-gradient(circle at 29% 73%, var(--star-faint) .4px, transparent 1.15px),
    radial-gradient(circle at 36% 76%, var(--star-faint) .45px, transparent 1.1px),
    radial-gradient(circle at 48% 73%, var(--star) .6px, transparent 1.35px),
    radial-gradient(circle at 60% 74%, var(--star-faint) .55px, transparent 1.25px),
    radial-gradient(circle at 68% 71%, var(--star-faint) .45px, transparent 1.15px),
    radial-gradient(circle at 83% 71%, var(--star) .65px, transparent 1.4px),
    radial-gradient(circle at 89% 75%, var(--star-faint) .5px, transparent 1.2px);
}
.login-brand-water {
  /* The mirrored image and its clip share the source image's waterline. */
  --waterline: 87.8%;
  position: absolute;
  translate: 0 -24px;
  inset: var(--waterline) 0 0;
  overflow: hidden;
  mix-blend-mode: screen;
  mask-image: linear-gradient(#000, rgb(0 0 0 / 64%) 54%, transparent);
}
.login-brand-water .login-brand-art {
  position: absolute;
  bottom: 0;
  transform: scaleY(-.58);
  transform-origin: center var(--waterline);
  filter: contrast(1.16) blur(.85px);
  opacity: .76;
}
.login-brand-water::after {
  content: '';
  position: absolute;
  inset: 0;
  background:
    repeating-linear-gradient(transparent 0 2px, rgb(9 15 23 / 16%) 3px 4px),
    linear-gradient(rgb(193 159 101 / 9%), rgb(105 134 170 / 7%) 54%, transparent);
}
.login-falcon {
  --falcon-offset: -2px;
  position: absolute;
  inset: 0;
  pointer-events: none;
  /* Feather the overlay into the original sky and leave the skyline fixed. */
  mask-image:
    linear-gradient(to right, transparent, #000 8% 84%, transparent 96%),
    linear-gradient(transparent 9%, #000 17% 70.6%, transparent 73%);
  mask-composite: intersect;
  background: linear-gradient(to right, #20242b, #25272c 48%, #1c2028);
}
.login-falcon-motion {
  position: absolute;
  inset: 0;
  translate: 0 var(--falcon-offset);
}
.login-falcon-motion > .login-brand-art {
  mask-image: linear-gradient(#000 70.4%, transparent 71.8%);
}
.login-brand-shimmer { display: none; }
@media (prefers-reduced-motion: no-preference) {
  .login-falcon-motion { animation: login-falcon-lift 2.4s linear infinite alternate; }
  .login-brand-shimmer {
    position: absolute;
    inset: 0;
    display: block;
    pointer-events: none;
    mix-blend-mode: lighten;
    opacity: 0;
    /* Constrain the moving highlight to the falcon, above the skyline. */
    mask-image:
      linear-gradient(110deg, transparent 40%, #000 48% 52%, transparent 60%),
      radial-gradient(ellipse 42% 25% at 47% 48%, #000 74%, transparent);
    mask-size: 260% 100%, 100% 100%;
    mask-position: 100% 0, center;
    mask-repeat: no-repeat;
    mask-composite: intersect;
    animation: login-brand-shimmer 5.5s linear .15s infinite;
  }
  .login-brand-shimmer .login-brand-art { filter: contrast(1.43) brightness(1.47) saturate(1.08); }
  .login-falcon-eye {
    position: absolute;
    /* Follow the eye opening in the source artwork. */
    top: 35.65%;
    left: 58.6%;
    width: 10.7%;
    height: 5.5%;
    clip-path: polygon(2% 28%, 10% 14%, 26% 5%, 43% 6%, 60% 12%, 79% 23%, 99% 32%, 91% 50%, 78% 67%, 60% 86%, 43% 94%, 27% 95%, 14% 84%, 5% 67%);
  }
  .login-falcon-eye::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 0 0 55% 53%;
    background: linear-gradient(154deg, #10151c 21%, #25282a 73%, #796f5d);
    transform-origin: center top;
    animation: login-falcon-blink 4s linear infinite;
  }
}
@keyframes login-falcon-lift {
  from { transform: translateY(0); }
  to { transform: translateY(-1.65%); }
}
@keyframes login-falcon-blink {
  0%, 40.5%, 48%, 100% { transform: scaleY(0); opacity: 0; }
  42.6%, 43.95% { transform: scaleY(1); opacity: 1; }
}
@keyframes login-brand-shimmer {
  from { mask-position: 100% 0, center; opacity: 0; }
  5%, 46% { opacity: .95; }
  54%, to { mask-position: 0 0, center; opacity: 0; }
}

</style>
