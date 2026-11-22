export {}

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    icon?: string
    permissions?: string[]
    public?: boolean
    hidden?: boolean
  }
}
