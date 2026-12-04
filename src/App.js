import "./App.scss";
import Footer from "./components/footer/Footer";
import Navbar from "./components/navbar/Navbar";
import Whatsapp from "./components/Whatsapp/Whatsapp";
import PageMotion from "./components/motion/PageMotion";
import CartContextProvider from "./context/CartContext";
import Router from "./router/Router";
import RouteMetadata from "./components/seo/RouteMetadata";
import { Amplify } from "aws-amplify";
import { Toaster } from "react-hot-toast";
if (process.env.REACT_APP_PREVIEW !== "true") Amplify.configure(require("./aws-exports").default);
const PreviewBanner = process.env.REACT_APP_PREVIEW === "true" ? require("./preview/PreviewBanner").default : null;
export default function App() {
  return <>
    <CartContextProvider>
      {PreviewBanner && <PreviewBanner />}
      <a className="skip-link" href="#main-content">Saltar al contenido</a>
      <Navbar />
      <Toaster />
      <main id="main-content" tabIndex={-1}>
        <RouteMetadata />
        <PageMotion><Router /></PageMotion>
      </main>
      <Whatsapp />
      <Footer />
    </CartContextProvider>
  </>;
}
