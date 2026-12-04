import { BookingIntro, BookingSteps } from "../../../../components/booking/BookingIntro";
import React, { useState, useEffect, useCallback } from "react";
import "./Nanacatli.scss";
import LocalPhoneRoundedIcon from "@mui/icons-material/LocalPhoneRounded";
import EmailRoundedIcon from "@mui/icons-material/EmailRounded";
import { tours4X4IDs } from "../../../../data/toursIDs";
import { API, graphqlOperation } from "../../../../utils/apiClient";
import { getTour4x4 } from "../../../../graphql/queries";
import PriceCard4x4 from "../../../../components/PriceCard4x4/PriceCard4x4";

const Nanacatli = () => {
  const [tourData, setTourData] = useState();

  const fetchTour = useCallback(async () => {
    const response = await API.graphql(
      graphqlOperation(getTour4x4, {
        id: tours4X4IDs.rutaNanacatli,
      })
    );
    const data = response.data.getTour4x4;

    return data;
  }, []);

  useEffect(() => {
    let active = true;
    setTourData(undefined);
    fetchTour().then(data => { if (active) setTourData(data); }).catch(() => { if (active) setTourData(null); });
    return () => { active = false; };
  }, [fetchTour]);

  return (
    <div className="nanacatli offroad-detail">
      <header className="page-hero"><div className="content-width"><p className="eyebrow">Xilitla 4x4</p><h1>Aldea Nanacatli en RZR o cuatrimoto</h1></div></header>
      <BookingIntro />
      <div className="offroad-photos">
        <div
          className={`header-nanacatli w-full bg-cover bg-center rounded-br-full flex justify-center items-center`}
        />
        <img
          className="md:w-48 md:h-48 w-20 h-20 rounded-full absolute md:bottom-[-9rem] bottom-[-3rem] md:left-36 left-3 border-8 border-white object-cover"
          src="/assets/images/tours4x4/nanacatli/circle-1.jpg"
          alt="Paisajes de la ruta nanacatli en Xilitla" loading="lazy"
        />
        <img
          className="md:w-56 md:h-56 w-36 h-36 rounded-full absolute md:bottom-[-7rem] bottom-[-3rem] md:left-[35rem] left-[7rem] border-8 border-white object-cover"
          src="/assets/images/tours4x4/nanacatli/circle-2.jpg"
          alt="Paisajes de la ruta nanacatli en Xilitla" loading="lazy"
        />
        <img
          className="md:w-64 md:h-64 w-48 h-48 rounded-full absolute md:bottom-2 bottom-32 md:right-52 right-[-4rem] border-8 border-white object-cover"
          src="/assets/images/tours4x4/nanacatli/circle-3.jpg"
          alt="Paisajes de la ruta nanacatli en Xilitla" loading="lazy"
        />
        <img
          className="md:w-80 md:h-80 w-64 h-64 rounded-full absolute top-8 right-[-5rem] border-8 border-white object-cover"
          src="/assets/images/tours4x4/nanacatli/circle-4.jpg"
          alt="Paisajes de la ruta nanacatli en Xilitla" loading="lazy"
        />
      </div>
      <div className="offroad-copy flex flex-col">
        {/* Información */}
        <div className="flex md:flex-row flex-col m-7">
          <div className="self-center m-3">
            <h2 className="font-bold text-[50px] text-[#502610]">
              Ruta Nanacatli
            </h2>
            <br />
            <p className="text-[20px] text-[#f37810] font-bold">
              En este tour te llevaremos a la hermosa aldea de Nanacatli en RZR
              o Cuatrimoto donde podras dar un recorrido por el lugar, tomarte
              fotos fantasticas.
              <br />
              <br />
              Duracion: 1:20 HRS Aprox
            </p>
          </div>
          <div className=" bg-[#f47a2d] md:w-[600px] md:h-[500px] w-[320px] h-[320px] rounded-full flex items-center flex-col justify-center">
            <h2 className="text-[#d6382c] md:text-4xl text-2xl font-bold">
              Xilitla 4x4
            </h2>
            <h3 className="text-white text-xl">Lugares a visitar</h3>
            <ul className="text-white md:mb-2 mb-0 font-semibold md:text-sm text-xs">
              <li>🔘Mirador Xilitla</li>
              <li>🔘Xilitla pueblo magico</li>
              <li>🔘Aldea Nanacatli (Aldea de los pitufos)</li>
            </ul>
            <h2 className="md:text-4xl text-2xl text-[#502610] font-bold">
              COTIZA Y RESERVA
            </h2>
            <div className="flex">
              <div className="text-white mr-1 md:text-sm text-xs">
                <p>
                  <LocalPhoneRoundedIcon />
                  444-189-0212
                </p>
                <p>
                  <LocalPhoneRoundedIcon />
                  444-119-4889
                </p>
                <p>
                  <LocalPhoneRoundedIcon />
                  489-688-0496
                </p>
              </div>
              <div className="text-white ml-1 md:text-sm text-xs">
                <p>
                  <EmailRoundedIcon />
                  sorprendentetour@gmail.com
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ruta */}
        {/* <section className="m-5">
          <h2 className="text-[40px] text-[#502610] font-bold">Mapa de ruta</h2>
          <img
            src="/assets/images/tours4x4/ruta-mirador.jpeg"
            alt="Mapa de la ruta nanacatli en Xilitla" loading="lazy"
            className="rounded-xl"
          />
        </section> */}
      </div>
      <PriceCard4x4 tour={tourData} />
      <BookingSteps />
    </div>
  );
};

export default Nanacatli;
