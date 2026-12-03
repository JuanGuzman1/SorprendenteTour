import React, { useEffect, useState, useCallback } from "react";
import { API, graphqlOperation } from "aws-amplify";
import { listOrders } from "./queries";
import { useAuthContext } from "../../context/AuthContext";

function Reservations() {
  const { user } = useAuthContext();
  const [orders, setOrders] = useState();

  const fetchUserOrders = useCallback(async () => {
    const response = await API.graphql(
      graphqlOperation(listOrders, {
        filter: {
          orderUserId: { eq: user.attributes.sub },
        },
      })
    );

    setOrders(response.data.listOrders.items);
  }, [user]);

  const fetchOrders = useCallback(async () => {
    const response = await API.graphql(graphqlOperation(listOrders));
    setOrders(response.data.listOrders.items);
  }, []);

  useEffect(() => {
    if (!user) {
      return;
    }
    if (user.attributes.email === "info@sorprendentetour.com") {
      fetchOrders().catch(() => setOrders([]));
    } else {
      fetchUserOrders().catch(() => setOrders([]));
    }
  }, [fetchUserOrders, user, fetchOrders]);

  return (
    <div className="legacy-page">
      <div
        className={`header bg-cover bg-center rounded-br-3xl flex justify-center items-center`}
      >
        <h1 className="text-white font-bold text-[50px]">Mis reservaciones</h1>
      </div>
      <div className="content-width overflow-x-auto mt-10 mb-10">
        <table className="border-separate border border-slate-500 self-center">
          <thead>
            <tr>
              <th className="border border-slate-600">Fecha de compra</th>
              <th className="border border-slate-600">Detalles</th>
              <th className="border border-slate-600">Total</th>
              <th className="border border-slate-600">Status</th>
              {user?.attributes?.email === "info@sorprendentetour.com" && (
                <>
                  <th className="border border-slate-600">Nombre</th>
                  <th className="border border-slate-600">Correo</th>
                  <th className="border border-slate-600">Telefono</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {orders &&
              orders.map((order) => {
                const cart = JSON.parse(order.cart);
                return (
                  <tr>
                    <td className="border border-slate-700 px-3">
                      {order.createdAt}
                    </td>
                    <td className="border border-slate-700 px-3">
                      {cart.map((c) => (
                        <div className="my-3">
                          <p>{c.name}</p>
                          <p>No. personas: {c.numPeople}</p>
                          <span>precio: {c.price}</span>
                          <p>Comida y/o desayuno: {c.breakfast}</p>
                        </div>
                      ))}
                    </td>
                    <td className="border border-slate-700 px-3">{order.total}</td>
                    <td className="border border-slate-700 px-3 text-primary font-bold">
                      {order.status === "APPROVED" && "Aprobado"}
                    </td>
                    {user?.attributes?.email ===
                      "info@sorprendentetour.com" && (
                      <>
                        <td className="border border-slate-700 px-3">
                          {order.User.name}
                        </td>
                        <td className="border border-slate-700 px-3">
                          {order.User.email}
                        </td>
                        <td className="border border-slate-700 px-3">
                          {order.User.phone}
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Reservations;
