const KEY = 'shareUsageData';

/** Google Analytics checks this flag before every hit. index.html sets it on page load. */
const GA_DISABLE_FLAG = 'ga-disable-G-R4Q52S5TDT';

/** On unless the person turned it off on this device. */
export const isUsageSharingOn = () => localStorage.getItem(KEY) !== 'false';

export const setUsageSharing = (on: boolean) => {
  localStorage.setItem(KEY, String(on));
  Object.assign(window, { [GA_DISABLE_FLAG]: !on });
};
