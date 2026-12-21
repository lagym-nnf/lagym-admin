import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Politika privatnosti — LA GYM",
  description: "Politika privatnosti LA GYM aplikacije",
};

const COMPANY = "LARA ARAČI GYM d.o.o.";
const ADDRESS = "Ulica Anke Krizmanić 10, 10360 Sesvete, Hrvatska";
const OIB = "32163867308";
// TODO(Bruno): potvrdi službeni kontakt e-mail za zahtjeve ispitanica
const CONTACT_EMAIL = "info@lagym.hr";
const LAST_UPDATED = "21. prosinca 2026.";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 text-gray-800">
      <h1 className="text-3xl font-extrabold text-gray-900">
        Politika privatnosti
      </h1>
      <p className="mt-2 text-sm text-gray-500">
        Zadnja izmjena: {LAST_UPDATED}
      </p>

      <section className="mt-8 space-y-6 leading-relaxed">
        <h2 className="text-xl font-bold text-gray-900">
          1. Voditelj obrade
        </h2>
        <p>
          Voditelj obrade osobnih podataka prikupljenih putem LA GYM
          aplikacije (lagym.hr i mobilne aplikacije) je {COMPANY},{" "}
          {ADDRESS}, OIB: {OIB}. Za sva pitanja o obradi podataka obrati
          nam se na{" "}
          <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          .
        </p>

        <h2 className="text-xl font-bold text-gray-900">
          2. Koje podatke prikupljamo
        </h2>
        <p>
          <strong>Podaci o računu:</strong> ime i prezime, e-mail adresa i
          lozinka (pohranjena u zaštićenom obliku), odnosno podaci koje nam
          proslijedi Google ako se prijavljuješ Google računom.
        </p>
        <p>
          <strong>Podaci o korištenju:</strong> odabrani ciljevi, razina i
          mjesto treniranja, upisani programi, odrađeni treninzi i izazovi.
          Podaci o tjelesnoj težini koje upisuješ u praćenje napretka
          spremaju se isključivo lokalno na tvom uređaju i ne prenose se na
          naše poslužitelje.
        </p>
        <p>
          <strong>Podaci o plaćanju:</strong> plaćanja obrađuje Stripe;
          podatke o kartici ne vidimo niti pohranjujemo. Kod nas se vode
          podaci o statusu članarine, kupljenim programima i narudžbama iz
          trgovine (uključujući adresu dostave).
        </p>
        <p>
          <strong>Tehnički podaci:</strong> osnovni zapisi potrebni za rad
          i sigurnost Usluge (npr. vrijeme prijave). Ne koristimo
          marketinške kolačiće ni alate za praćenje trećih strana.
        </p>

        <h2 className="text-xl font-bold text-gray-900">
          3. Svrhe i pravne osnove obrade
        </h2>
        <p>
          Podatke obrađujemo radi pružanja Usluge i izvršenja ugovora
          (članak 6. st. 1. t. b GDPR-a), ispunjenja zakonskih obveza poput
          računovodstvenih propisa (t. c), te na temelju legitimnog
          interesa za sigurnost i unaprjeđenje Usluge (t. f). Podatke ne
          prodajemo niti dijelimo u marketinške svrhe.
        </p>

        <h2 className="text-xl font-bold text-gray-900">
          4. Izvršitelji obrade
        </h2>
        <p>
          U pružanju Usluge koristimo pouzdane pružatelje koji podatke
          obrađuju u naše ime i prema našim uputama: Supabase (baza
          podataka i prijava), Stripe (naplata), Vercel (poslužitelji) i
          Google (prijava Google računom). Pojedini pružatelji podatke mogu
          obrađivati izvan EU-a, pri čemu se primjenjuju standardne
          ugovorne klauzule Europske komisije.
        </p>

        <h2 className="text-xl font-bold text-gray-900">
          5. Rokovi čuvanja
        </h2>
        <p>
          Podatke čuvamo dok postoji tvoj račun. Račun možeš u svakom
          trenutku izbrisati u aplikaciji (Profil → Izbriši račun), čime se
          brišu podaci o računu i korištenju. Podatke o izdanim računima i
          plaćanjima čuvamo u rokovima propisanima računovodstvenim i
          poreznim propisima (do 11 godina).
        </p>

        <h2 className="text-xl font-bold text-gray-900">6. Tvoja prava</h2>
        <p>
          Imaš pravo na pristup svojim podacima, ispravak, brisanje,
          ograničenje obrade, prenosivost te pravo na prigovor. Zahtjev
          možeš poslati na{" "}
          <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          , a odgovaramo bez odgađanja, najkasnije u roku od mjesec dana.
          Ako smatraš da tvoje podatke obrađujemo nezakonito, možeš podnijeti
          pritužbu Agenciji za zaštitu osobnih podataka (azop.hr).
        </p>

        <h2 className="text-xl font-bold text-gray-900">7. Sigurnost</h2>
        <p>
          Primjenjujemo odgovarajuće tehničke i organizacijske mjere
          zaštite: šifrirani prijenos podataka (HTTPS), kontrolu pristupa i
          pohranu lozinki u zaštićenom obliku.
        </p>

        <h2 className="text-xl font-bold text-gray-900">8. Djeca</h2>
        <p>
          Usluga nije namijenjena osobama mlađima od 16 godina bez
          suglasnosti roditelja ili skrbnika. Ne prikupljamo svjesno podatke
          djece.
        </p>

        <h2 className="text-xl font-bold text-gray-900">9. Izmjene</h2>
        <p>
          Ovu Politiku možemo povremeno ažurirati; važeća verzija uvijek je
          objavljena na ovoj stranici s datumom zadnje izmjene.
        </p>

        <p className="pt-4 text-sm text-gray-500">
          {COMPANY}, {ADDRESS} · OIB: {OIB} ·{" "}
          <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
        </p>
      </section>
    </main>
  );
}
