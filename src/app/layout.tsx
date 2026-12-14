import "./globals.scss"
import StoreProvider from "./StoreProvider"

export default function RootLayout({
  children,
}: Readonly<{
  // eslint-disable-next-line no-undef
  children: React.ReactNode;
}>) {
  const version = process.env.NEXT_PUBLIC_APP_VERSION;

  return (
    <html lang="en">
      <meta name="version" content={version} />
      
      <body>
      <StoreProvider>
        {children}
      </StoreProvider>
      </body>
    </html>
  );
}