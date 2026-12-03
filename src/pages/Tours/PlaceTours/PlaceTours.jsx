import React from "react";
import { useParams } from "react-router-dom";
import TourCatalog from "../../../components/catalog/TourCatalog";
import NotFound from "../../NotFound/NotFound";
import { cities } from "../../../data/catalog";
export default function PlaceTours() {
  const {
    place
  } = useParams();
  return cities[place] ? <TourCatalog place={place} /> : <NotFound />;
}
