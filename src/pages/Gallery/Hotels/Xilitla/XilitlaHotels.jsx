import React from "react";
import ImageGallery from "../../../../components/Gallery/ImageGallery";
import {
  hotelCasaBlanca,
  hotelCafeNaranja,
  hotelCaminoSurreal,
  hotelMagnolia,
  hotelRealDeLua,
  hotelSierraLinda,
  hotelZiyaketzas,
} from "../../../../data/images";
import "./XilitlaHotels.scss";

const XilitlaHotels = () => {
  return (
    <div className="xilitla-hotels legacy-page">
      <div
        className={`header-gallery-xilitla bg-cover bg-center rounded-br-3xl flex justify-center items-center`}
      >
        <h1 className="text-white text-center font-bold text-[50px]">
          Hoteles en Xilitla
        </h1>
      </div>
      {/* hoteles xilitla */}
      <div className="flex flex-col items-center justify-center p-5">
        <div className="mt-5">
          <p className="text-[20px] text-center text-gray-400">
            Aqui tenemos unas opciones de hoteles para hospedarte en Xilitla,
            contactanos pregunta por el de tu preferencia y has tu reservacion.
          </p>
        </div>
        <div className="mt-5">
          <h2 className="text-[30px] text-center">HOTEL CASA BLANCA</h2>
          <ImageGallery data={hotelCasaBlanca} />
        </div>
        <div className="mt-5">
          <h2 className="text-[30px] text-center">HOTEL CAFE Y NARANJA</h2>
          <ImageGallery data={hotelCafeNaranja} />
        </div>
        <div className="mt-5">
          <h2 className="text-[30px] text-center">HOTEL CAMINO SURREAL</h2>
          <ImageGallery data={hotelCaminoSurreal} />
        </div>
        <div className="mt-5">
          <h2 className="text-[30px] text-center">HOTEL MAGNOLIA</h2>
          <ImageGallery data={hotelMagnolia} />
        </div>
        <div className="mt-5">
          <h2 className="text-[30px] text-center">HOTEL REAL DE LUA</h2>
          <ImageGallery data={hotelRealDeLua} />
        </div>
        <div className="mt-5">
          <h2 className="text-[30px] text-center">HOTEL SIERRA LINDA</h2>
          <ImageGallery data={hotelSierraLinda} />
        </div>
        <div className="mt-5">
          <h2 className="text-[30px] text-center">HOTEL ZIYAKETZAS</h2>
          <ImageGallery data={hotelZiyaketzas} />
        </div>
      </div>
    </div>
  );
};

export default XilitlaHotels;
