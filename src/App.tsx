/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export default function App() {
  return (
    <iframe
      src={`${import.meta.env.BASE_URL}imposter_stealth_v12.html`}
      title="IMPOSTER — Stealth Edition"
      className="fixed inset-0 h-[100dvh] w-full border-0 bg-[#07080c]"
      allow="clipboard-write; screen-wake-lock"
    />
  );
}
