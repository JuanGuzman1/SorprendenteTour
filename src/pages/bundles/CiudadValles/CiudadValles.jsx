import BundleInformation from "../../../components/booking/BundleInformation";
import { BookingIntro, BookingSteps } from "../../../components/booking/BookingIntro";
import React, { useCallback, useEffect, useState } from "react";
import "./CiudadValles.scss";
import TourIcon from "@mui/icons-material/Tour";
import Tours from "./Tours";




import { bundlesIDs } from "../../../data/bundlesIDs";
import { API, graphqlOperation } from "../../../utils/apiClient";
import { getBundle } from "../../../graphql/queries";
import PriceCard from "../../../components/PriceCard/PriceCard";

const CiudadValles = () => {
  const [tour, setTour] = useState(1);
  const [bundleData, setBundleData] = useState();

  const fetchBundle = useCallback(async () => {
    let bundleID;
    switch (tour) {
      case 1:
        bundleID = bundlesIDs.bundle1;
        break;
      case 2:
        bundleID = bundlesIDs.bundle2;
        break;
      case 3:
        bundleID = bundlesIDs.bundle3;
        break;
      case 4:
        bundleID = bundlesIDs.bundle4;
        break;
      case 5:
        bundleID = bundlesIDs.bundle5;
        break;
      case 6:
        bundleID = bundlesIDs.bundle6;
        break;
      default:
        break;
    }
    const { data } = await API.graphql(
      graphqlOperation(getBundle, {
        id: bundleID,
      })
    );
    const newBundleData = {
      id: data.getBundle.id,
      departure: "ciudad-valles",
      name: data.getBundle.name,
      p2price: data.getBundle.p2pValles,
      p3price: data.getBundle.p3pValles,
      p4price: data.getBundle.p4pValles,
      p5price: data.getBundle.p5pValles,
    };
    return newBundleData;
  }, [tour]);

  useEffect(() => {
    let active = true;
    setBundleData(undefined);
    fetchBundle().then(data => { if (active) setBundleData(data); }).catch(() => { if (active) setBundleData(null); });
    return () => { active = false; };
  }, [fetchBundle]);

  return (
    <div className="bundle-page">
      <div
        className={`header-valles bg-cover bg-center rounded-br-3xl flex justify-center items-center`}
      >
        <h1 className="text-white font-bold text-[50px]">Paquetes con hotel desde Ciudad Valles</h1>
      </div>
      <BookingIntro />
      {/* tours */}
      <div className="bundle-layout">
        <aside className="w-64 m-5" aria-label="Sidebar">
          <div className="px-3 py-4 overflow-y-auto rounded bg-gray-50 dark:bg-gray-800">
            <ul className="space-y-2">
              <li>
                <button
                  onClick={() => setTour(1)}
                  className={`${
                    tour === 1 ? "bg-green-300" : ""
                  } flex items-center p-2 text-base font-normal text-gray-900 rounded-lg dark:text-white hover:bg-green-200 dark:hover:bg-gray-700`}
                >
                  <TourIcon />
                  <span className="ml-3">1 Tour y 2 Noches</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => setTour(2)}
                  className={`${
                    tour === 2 ? "bg-green-300" : ""
                  } flex items-center p-2 text-base font-normal text-gray-900 rounded-lg dark:text-white hover:bg-green-200 dark:hover:bg-gray-700`}
                >
                  <TourIcon />
                  <span className="flex-1 ml-3 whitespace-nowrap">
                    2 Tours y 3 Noches
                  </span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => setTour(3)}
                  className={`${
                    tour === 3 ? "bg-green-300" : ""
                  } flex items-center p-2 text-base font-normal text-gray-900 rounded-lg dark:text-white hover:bg-green-200 dark:hover:bg-gray-700`}
                >
                  <TourIcon />
                  <span className="flex-1 ml-3 whitespace-nowrap">
                    3 Tour y 4 Noches
                  </span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => setTour(4)}
                  className={`${
                    tour === 4 ? "bg-green-300" : ""
                  } flex items-center p-2 text-base font-normal text-gray-900 rounded-lg dark:text-white hover:bg-green-200 dark:hover:bg-gray-700`}
                >
                  <TourIcon />
                  <span className="flex-1 ml-3 whitespace-nowrap">
                    4 Tours y 5 Noches
                  </span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => setTour(5)}
                  className={`${
                    tour === 5 ? "bg-green-300" : ""
                  } flex items-center p-2 text-base font-normal text-gray-900 rounded-lg dark:text-white hover:bg-green-200 dark:hover:bg-gray-700`}
                >
                  <TourIcon />
                  <span className="flex-1 ml-3 whitespace-nowrap">
                    5 Tours y 6 Noches
                  </span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => setTour(6)}
                  className={`${
                    tour === 6 ? "bg-green-300" : ""
                  } flex items-center p-2 text-base font-normal text-gray-900 rounded-lg dark:text-white hover:bg-green-200 dark:hover:bg-gray-700`}
                >
                  <TourIcon />
                  <span className="flex-1 ml-3 whitespace-nowrap">
                    6 Tours y 7 Noches
                  </span>
                </button>
              </li>
            </ul>
          </div>
        </aside>
        <div>
          <section className="m-5">
            <Tours tour={tour} />
          </section>
        </div>
        <div className="md:w-1/3 w-full mb-8 md:mb-0">
          <PriceCard bundle={bundleData} isBundle />
        </div>
      </div>
      <BundleInformation city="Ciudad Valles" slug="ciudad-valles" />
      <BookingSteps />
    </div>
  );
};

export default CiudadValles;
