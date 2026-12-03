import "./App.scss";
import Footer from "./components/footer/Footer";
import Navbar from "./components/navbar/Navbar";
import Whatsapp from "./components/Whatsapp/Whatsapp";
import PageMotion from "./components/motion/PageMotion";
import CartContextProvider from "./context/CartContext";
import Router from "./router/Router";
import RouteMetadata from "./components/seo/RouteMetadata";
import { Amplify } from "aws-amplify";
import awsExports from "./aws-exports";
import { Toaster } from "react-hot-toast";
Amplify.configure(awsExports);
export default function App() {
  return <>
    <CartContextProvider>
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
