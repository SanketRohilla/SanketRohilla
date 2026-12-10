<p align="center">
  <img src="./assets/kernel-header.svg" width="100%" alt="Sanket Rohilla — Systems & Kernel Engineer" />
</p>

<p align="center">
  <strong>Low-level systems &amp; kernel engineering for ARM64 Android, UEFI/XNU, and OpenCore ACPI.</strong><br />
  <a href="https://github.com/SanketRohilla?tab=repositories">Repositories</a> ·
  <a href="https://github.com/SanketRohilla/android_kernel_xiaomi_sm6225_6.18">Linux 6.18.67 GKI</a> ·
  <a href="https://github.com/SanketRohilla/orangefox_device_xiaomi_tapas_618/releases/tag/ofox14_v1.0">OrangeFox 14.1</a> ·
  <a href="https://github.com/SanketRohilla/ThinkPad-X1C6-Hackintosh">ThinkPad OpenCore</a>
</p>

## `./whoami`

```c
struct engineer_profile {
    const char *name      = "Sanket Rohilla";
    const char *focus     = "Linux Kernel Bringup · Recovery Graphics · UEFI/XNU · ACPI";
    const char *targets[] = { "Qualcomm SM6225 (tapas/topaz)", "ThinkPad X1C6 / T490" };
    const char *toolchain = "AOSP Clang LTO · Strict CFI · ARM64 NEON · ASL · C / C++";
    const char *ethos     = "Read the hardware, fix the root cause, benchmark the frame.";
};
```

## `./featured-builds`

<table>
  <tr>
    <td width="50%" valign="top">
      <h3><a href="https://github.com/SanketRohilla/android_kernel_xiaomi_sm6225_6.18">Linux 6.18.67 GKI — SM6225</a></h3>
      <p>Forward-ported Qualcomm SM6225 SoC &amp; 13 out-of-tree techpacks from 5.15 to Linux 6.18.67 LTS with Full Clang LTO, strict CFI, BakaSU/NoKSU, and cross-ROM HyperOS / OxygenOS / AOSP boot fixes.</p>
      <p><code>C</code> <code>ARM64</code> <code>Clang LTO</code> <code>fscrypt</code> <code>SELinux</code></p>
    </td>
    <td width="50%" valign="top">
      <h3><a href="https://github.com/SanketRohilla/orangefox_device_xiaomi_tapas_618">OrangeFox 14.1 (120Hz NEON)</a></h3>
      <p>Custom ARM64 NEON <code>minuitwrp</code> blitter &amp; font path cutting render+blit latency from <code>38.6 ms</code> to <code>8.1 ms</code>, non-modeset 120Hz DRM flips, FBE decryption, and KTD2691 V4L2 torch.</p>
      <p><code>C++</code> <code>ARM64 NEON</code> <code>DRM/KMS</code> <code>V4L2</code></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3><a href="https://github.com/SanketRohilla/hakios-xnu-kernel">HakiOS XNU &amp; Project Mu UEFI</a></h3>
      <p>Experimental ARM64 bare-metal exploration: booting Apple's open-source XNU kernel and <a href="https://github.com/SanketRohilla/Mu-Silicium">Project Mu UEFI</a> on SM6225 hardware alongside <a href="https://github.com/SanketRohilla/android_kernel_xiaomi_sm6225_7.3">Linux 7.3 GKI</a> research.</p>
      <p><code>XNU</code> <code>UEFI</code> <code>ARM64</code> <code>Linux 7.3</code></p>
    </td>
    <td width="50%" valign="top">
      <h3><a href="https://github.com/SanketRohilla/ThinkPad-X1C6-Hackintosh">ThinkPad OpenCore EFI Suites</a></h3>
      <p>Custom ACPI/ASL patching, power management, and post-install suites for Lenovo ThinkPad <a href="https://github.com/SanketRohilla/ThinkPad-X1C6-Hackintosh">X1 Carbon 6th Gen</a> and <a href="https://github.com/SanketRohilla/ThinkPad-T490-Hackintosh">T490</a> across macOS Sonoma, Sequoia &amp; Tahoe.</p>
      <p><code>ASL</code> <code>ACPI</code> <code>OpenCore</code> <code>macOS</code></p>
    </td>
  </tr>
</table>

> **Other experiments:** [`victory-7900xtx`](https://github.com/SanketRohilla/victory-7900xtx) (AMD RDNA3 compatibility tuning) · [`gods-eye-view`](https://github.com/SanketRohilla/gods-eye-view) (3D spatial telemetry globe) · [`SysPulse`](https://github.com/SanketRohilla/SysPulse)

## `./toolchain`

<p>
  <code>C</code>&nbsp;
  <code>C++</code>&nbsp;
  <code>ARM64 / NEON</code>&nbsp;
  <code>LLVM / Clang Full LTO</code>&nbsp;
  <code>Linux Kernel (6.18 / 7.3)</code>&nbsp;
  <code>XNU / Project Mu UEFI</code>&nbsp;
  <code>ACPI / ASL</code>&nbsp;
  <code>Python</code>&nbsp;
  <code>GitHub Actions</code>
</p>

## `./pipeline-pulse`

An auto-updated oscilloscope waveform &amp; silicon contribution matrix generated directly from real GitHub activity via GitHub Actions.

<p align="center">
  <img src="./assets/pipeline-pulse.svg" width="100%" alt="Pipeline Pulse — SanketRohilla Live GitHub Telemetry" />
</p>

<p align="center">
  <sub>Shipping kernels, debugging hardware bringup, and building cross-platform tools.</sub>
</p>
