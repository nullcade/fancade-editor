declare module "serviceWorkerRegistration" {
  export function register(config?: {
    onUpdate?: (registration: ServiceWorkerRegistration) => void;
    onSuccess?: (registration: ServiceWorkerRegistration) => void;
  }): void;
  export function unregister(): void;
}