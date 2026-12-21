import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Uvjeti korištenja — LA GYM",
  description: "Uvjeti korištenja LA GYM aplikacije",
};

const COMPANY = "LARA ARAČI GYM d.o.o.";
const ADDRESS = "Ulica Anke Krizmanić 10, 10360 Sesvete, Hrvatska";
const OIB = "32163867308";
const MB = "05652634";
// TODO(Bruno): potvrdi službeni kontakt e-mail za prigovore korisnica
const CONTACT_EMAIL = "info@lagym.hr";
const LAST_UPDATED = "21. prosinca 2026.";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 text-gray-800">
      <h1 className="text-3xl font-extrabold text-gray-900">
        Uvjeti korištenja
      </h1>
      <p className="mt-2 text-sm text-gray-500">
        Zadnja izmjena: {LAST_UPDATED}
      </p>

      <section className="mt-8 space-y-6 leading-relaxed">
        <h2 className="text-xl font-bold text-gray-900">1. Tko smo</h2>
        <p>
          Uslugu LA GYM (web aplikacija na lagym.hr i mobilne aplikacije,
          dalje: &bdquo;Usluga&ldquo;) pruža {COMPANY}, {ADDRESS}, OIB:{" "}
          {OIB}, MB: {MB} (dalje: &bdquo;LA GYM&ldquo;, &bdquo;mi&ldquo;).
          Otvaranjem računa ili korištenjem Usluge prihvaćaš ove Uvjete
          korištenja.
        </p>

        <h2 className="text-xl font-bold text-gray-900">2. Usluga</h2>
        <p>
          LA GYM pruža programe treninga, video vježbe, recepte, dnevne
          izazove, praćenje napretka, coaching sadržaje i trgovinu fitness
          opreme i odjeće. Pristup većini sadržaja zahtijeva aktivnu
          članarinu, a pojedini programi kupuju se zasebno i trajno.
        </p>

        <h2 className="text-xl font-bold text-gray-900">3. Račun</h2>
        <p>
          Za korištenje Usluge potrebno je otvoriti račun s točnim podacima
          i čuvati pristupne podatke. Usluga je namijenjena osobama starijim
          od 16 godina; mlađe osobe mogu je koristiti samo uz suglasnost
          roditelja ili skrbnika. Račun je osoban i ne smije se dijeliti.
        </p>

        <h2 className="text-xl font-bold text-gray-900">
          4. Članarina i probno razdoblje
        </h2>
        <p>
          Članarina se ugovara kao automatski obnavljajuća pretplata na 1,
          3, 6 ili 12 mjeseci, prema cijenama istaknutima u aplikaciji u
          trenutku kupnje. Sve cijene istaknute su u eurima i konačne su.
          Nove korisnice ostvaruju pravo na besplatno probno razdoblje od 3
          dana uz unos podataka o kartici; ako članarinu ne otkažeš prije
          isteka probnog razdoblja, naplaćuje se odabrani iznos, a zatim se
          članarina automatski obnavlja na kraju svakog razdoblja.
        </p>
        <p>
          Članarinu u svakom trenutku možeš otkazati putem opcije
          &bdquo;Upravljaj&ldquo; u aplikaciji (Stripeov korisnički portal).
          Otkazom članarina ostaje aktivna do kraja već plaćenog razdoblja,
          a daljnjih naplata nema. Već plaćeni iznosi se ne vraćaju, osim
          kada je to propisano zakonom.
        </p>

        <h2 className="text-xl font-bold text-gray-900">
          5. Jednokratna kupnja programa
        </h2>
        <p>
          Pojedini programi treninga kupuju se jednokratno, po cijeni
          istaknutoj u aplikaciji. Kupnjom stječeš trajan pristup tom
          programu unutar svog računa, neovisno o statusu članarine, dok
          god tvoj račun postoji.
        </p>

        <h2 className="text-xl font-bold text-gray-900">
          6. Pravo na jednostrani raskid
        </h2>
        <p>
          Kod kupnje digitalnog sadržaja (članarina, programi) izričito
          pristaješ na to da isporuka počinje odmah te potvrđuješ da time,
          sukladno Zakonu o zaštiti potrošača, gubiš pravo na jednostrani
          raskid ugovora u roku od 14 dana. Besplatno probno razdoblje
          omogućuje ti da Uslugu isprobaš prije prve naplate.
        </p>
        <p>
          Kod kupnje robe u trgovini (oprema, odjeća) imaš pravo na
          jednostrani raskid ugovora u roku od 14 dana od preuzimanja robe,
          bez navođenja razloga, obaviješću na niže navedeni e-mail.
          Robu je potrebno vratiti neoštećenu i u izvornom pakiranju;
          izravne troškove povrata snosi kupac, a plaćeni iznos vraćamo u
          roku od 14 dana od primitka vraćene robe.
        </p>

        <h2 className="text-xl font-bold text-gray-900">7. Prigovori</h2>
        <p>
          Pisani prigovor možeš podnijeti na adresu {COMPANY}, {ADDRESS},
          ili e-mailom na{" "}
          <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          . Na prigovor odgovaramo u roku od 15 dana od zaprimanja.
        </p>

        <h2 className="text-xl font-bold text-gray-900">
          8. Zdravstveno upozorenje
        </h2>
        <p>
          Sadržaj Usluge informativne je i edukativne prirode i ne
          predstavlja medicinski savjet. Prije početka vježbanja ili
          promjene prehrane posavjetuj se s liječnikom, osobito ako imaš
          zdravstvenih tegoba ili si trudna. Treniraš dobrovoljno i na
          vlastitu odgovornost, u skladu sa svojim mogućnostima.
        </p>

        <h2 className="text-xl font-bold text-gray-900">
          9. Intelektualno vlasništvo
        </h2>
        <p>
          Svi sadržaji Usluge (programi, videozapisi, fotografije, tekstovi,
          recepti, žig LA GYM) vlasništvo su tvrtke {COMPANY} ili njezinih
          partnera i smiju se koristiti isključivo za osobne, nekomercijalne
          potrebe. Zabranjeno je kopiranje, distribucija, javno prikazivanje
          i dijeljenje sadržaja ili pristupnih podataka trećim osobama.
        </p>

        <h2 className="text-xl font-bold text-gray-900">
          10. Nedopušteno korištenje i ukidanje računa
        </h2>
        <p>
          Zadržavamo pravo privremeno ili trajno uskratiti pristup računu
          koji krši ove Uvjete, zloupotrebljava Uslugu ili ugrožava druge
          korisnice, uz povrat razmjernog dijela plaćenog iznosa kada je to
          primjenjivo.
        </p>

        <h2 className="text-xl font-bold text-gray-900">11. Odgovornost</h2>
        <p>
          Uslugu pružamo s pažnjom dobrog gospodarstvenika, ali ne jamčimo
          njezinu neprekidnu dostupnost. U granicama dopuštenima zakonom,
          odgovaramo samo za štetu prouzročenu namjerom ili krajnjom
          nepažnjom. Ništa u ovim Uvjetima ne ograničava prava koja ti
          pripadaju prema prisilnim propisima o zaštiti potrošača.
        </p>

        <h2 className="text-xl font-bold text-gray-900">
          12. Izmjene i mjerodavno pravo
        </h2>
        <p>
          Ove Uvjete možemo izmijeniti, o čemu ćemo te obavijestiti putem
          aplikacije ili e-maila; nastavak korištenja nakon izmjena smatra
          se prihvaćanjem. Na ove Uvjete primjenjuje se pravo Republike
          Hrvatske, a za sporove je nadležan stvarno nadležni sud u
          Zagrebu, ne dirajući u prava potrošača na nadležnost prema
          vlastitom prebivalištu.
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
