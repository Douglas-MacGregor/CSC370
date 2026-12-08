import 'cookie-session'

declare global {
    namespace CookieSessionInterfaces {
        interface CookieSessionObject {
            uid?: number
        }
    }
}
