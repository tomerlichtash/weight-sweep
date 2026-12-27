import Head from 'next/head';
import '../../../shared.css';

export default function App({ Component, pageProps }) {
  return (
    <>
      <Head>
        <title>weight-sweep, Next.js</title>
        <link rel="icon" href="data:," />
      </Head>
      <Component {...pageProps} />
    </>
  );
}
