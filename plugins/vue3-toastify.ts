import Vue3Toastify, { toast } from 'vue3-toastify';
import 'vue3-toastify/dist/index.css';
import { useToastStore } from '@/stores/toastStore';

export default defineNuxtPlugin((nuxtApp: any) => {
  nuxtApp.vueApp.use(Vue3Toastify, { autoClose: 1000 });

  // A short green confirmation. Use showError for anything that went wrong.
  const showToast = (msg:string) => {
    const toastStore = useToastStore();
    toast.success(msg, {
      position: toast.POSITION.TOP_RIGHT,
      autoClose: 1000,
    });

    toastStore.setMessage(msg);
    toastStore.clearMessage();

  };

  // A red toast that stays until it is closed, so the reason can be read
  // (and copied) instead of vanishing after a second as a green "saved" would.
  const showError = (msg:string) => {
    toast.error(msg, {
      position: toast.POSITION.TOP_RIGHT,
      autoClose: false,
    });
  };

  return {
    provide: {
      showToast,
      showError,
    },
  };
});
