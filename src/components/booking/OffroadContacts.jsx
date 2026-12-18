import React from "react";
import LocalPhoneRoundedIcon from "@mui/icons-material/LocalPhoneRounded";
import EmailRoundedIcon from "@mui/icons-material/EmailRounded";
import { contactPhones } from "../../data/contactPhones";

export default function OffroadContacts() {
  return <div className="offroad-contacts">
    <div>
      {contactPhones.map(({ display, href }) => <a key={href} href={href}>
        <LocalPhoneRoundedIcon fontSize="small" aria-hidden="true" /> {display}
      </a>)}
    </div>
    <a href="mailto:sorprendentetour@gmail.com">
      <EmailRoundedIcon fontSize="small" aria-hidden="true" /> sorprendentetour@gmail.com
    </a>
  </div>;
}
