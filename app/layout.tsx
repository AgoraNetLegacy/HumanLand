import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {title:"HumanLand · A place to think together",description:"A local demonstration of thoughtful, human-led discussion.",icons:{icon:"/flower-of-life.svg"}};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html> }
