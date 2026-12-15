/* MCU Story Tracker: real posters, backdrops, trailers and IMDb links.
 *
 * Loaded after data.js. Every field is optional except tmdb; anything missing falls back to the
 * typographic poster (MCU.art) or a search link, so a new title works before its media is added.
 *
 * Fields
 *   tmdb      The title's TMDB page: "movie/<id>", "tv/<id>", "tv/<id>/season/<n>" or "collection/<id>".
 *   imdb      IMDb title id, for a direct IMDb link.
 *   poster    TMDB poster file. Served from https://image.tmdb.org/t/p/<size><file>.
 *   backdrop  TMDB backdrop file: the wide still behind "Up next" and the title panel.
 *   trailer   YouTube id of the official trailer, from the studio's or distributor's channel.
 *             The first three films use licensed trailer channels, as the studios have no full upload.
 *
 * To find a poster or backdrop file, open the title on themoviedb.org, open the image, and copy the
 * file name from its address (the part after /t/p/w500). Then run `node scripts/check-media.js`,
 * which checks that every image and trailer still loads.
 */
window.MCU.media = {
  /* ---------- Phase 1 ---------- */
  im1: { tmdb: "movie/1726", imdb: "tt0371746", poster: "/78lPtwv72eTNqFW9COBYI0dWDJa.jpg", backdrop: "/cKvDv2LpwVEqbdXWoQl4XgGN6le.jpg", trailer: "8ugaeA-nMTc" },
  hulk: { tmdb: "movie/1724", imdb: "tt0800080", poster: "/gKzYx79y0AQTL4UAk1cBQJ3nvrm.jpg", backdrop: "/xfBnQ4mgf1jYZsscJGJjr6ce0Ar.jpg", trailer: "xbqNb2PFKKA" },
  im2: { tmdb: "movie/10138", imdb: "tt1228705", poster: "/6WBeq4fCfn7AN0o21W9qNcRF2l9.jpg", backdrop: "/7lmBufEG7P7Y1HClYK3gCxYrkgS.jpg", trailer: "BoohRoVA9WQ" },
  thor: { tmdb: "movie/10195", imdb: "tt0800369", poster: "/prSfAi1xGrhLQNxVSUFh61xQ4Qy.jpg", backdrop: "/1wOu8rdvPxU1ObHi20VcRhfNpbo.jpg", trailer: "JOddp-nlNvQ" },
  cap1: { tmdb: "movie/1771", imdb: "tt0458339", poster: "/vSNxAJTlD0r02V9sPYpOjqDZXUK.jpg", backdrop: "/yFuKvT4Vm3sKHdFY4eG6I4ldAnn.jpg", trailer: "JerVrbLldXw" },
  av1: { tmdb: "movie/24428", imdb: "tt0848228", poster: "/RYMX2wcKCBAr24UyPD7xwmjaTn.jpg", backdrop: "/9BBTo63ANSmhC4e6r62OJFuK2GL.jpg", trailer: "eOrNdBpGMv8" },

  /* ---------- Phase 2 ---------- */
  im3: { tmdb: "movie/68721", imdb: "tt1300854", poster: "/qhPtAc1TKbMPqNvcdXSOn9Bn7hZ.jpg", backdrop: "/iVped1djsF0tvGkvnHbzsE3ZPTF.jpg", trailer: "f_h95mEd4TI" },
  tdw: { tmdb: "movie/76338", imdb: "tt1981115", poster: "/wp6OxE4poJ4G7c0U2ZIXasTSMR7.jpg", backdrop: "/5o88bbqcV5STn56jqOeovaaWbAE.jpg", trailer: "npvJ9FTgZbM" },
  tws: { tmdb: "movie/100402", imdb: "tt1843866", poster: "/tVFRpFw3xTedgPGqxW0AOI8Qhh0.jpg", backdrop: "/5YAssBZnyFJ8uAUf6iWNH1o0MjO.jpg", trailer: "tbayiPxkUMM" },
  gotg1: { tmdb: "movie/118340", imdb: "tt2015381", poster: "/r7vmZjiyZw9rpJMQJdXpjgiCOk9.jpg", backdrop: "/uLtVbjvS1O7gXL8lUOwsFOH4man.jpg", trailer: "d96cjJhvlMA" },
  aou: { tmdb: "movie/99861", imdb: "tt2395427", poster: "/4ssDuvEDkSArWEdyBl2X5EHvYKU.jpg", backdrop: "/kIBK5SKwgqIIuRKhhWrJn3XkbPq.jpg", trailer: "tmeOjFno6Do" },
  antman: { tmdb: "movie/102899", imdb: "tt0478970", poster: "/rQRnQfUl3kfp78nCWq8Ks04vnq1.jpg", backdrop: "/1K3JmSNUN8OpjYsCjc0Hy0SYxAb.jpg", trailer: "pWdKf3MneyI" },

  /* ---------- Phase 3 ---------- */
  cw: { tmdb: "movie/271110", imdb: "tt3498820", poster: "/rAGiXaUfPzY7CDEyNKUofk3Kw2e.jpg", backdrop: "/wdwcOBMkt3zmPQuEMxB3FUtMio2.jpg", trailer: "43NWzay3W4s" },
  ds1: { tmdb: "movie/284052", imdb: "tt1211837", poster: "/xf8PbyQcR5ucXErmZNzdKR0s8ya.jpg", backdrop: "/kkoiH8ZWxJ9WSAjOadGtuHUQxbm.jpg", trailer: "HSzx-zryEgM" },
  gotg2: { tmdb: "movie/283995", imdb: "tt3896198", poster: "/y4MBh0EjBlMuOzv9axM4qJlmhzz.jpg", backdrop: "/aJn9XeesqsrSLKcHfHP4u5985hn.jpg", trailer: "wUn05hdkhjM" },
  smhc: { tmdb: "movie/315635", imdb: "tt2250912", poster: "/c24sv2weTHPsmDa7jEMN0m2P3RT.jpg", backdrop: "/fn4n6uOYcB6Uh89nbNPoU2w80RV.jpg", trailer: "rk-dF1lIbIg" },
  rag: { tmdb: "movie/284053", imdb: "tt3501632", poster: "/rzRwTcFvttcN1ZpX2xv4j3tSdJu.jpg", backdrop: "/vLmHH8jAy8Jq8uBsLucd3592WGh.jpg", trailer: "ue80QwXMRHg" },
  bp: { tmdb: "movie/284054", imdb: "tt1825683", poster: "/uxzzxijgPIY7slzFvMotPv8wjKA.jpg", backdrop: "/b6ZJZHUdMEFECvGiDpJjlfUWela.jpg", trailer: "xjDjIWPwcPU" },
  iw: { tmdb: "movie/299536", imdb: "tt4154756", poster: "/7WsyChQLEftFiDOVTGkv3hFpyyt.jpg", backdrop: "/mDfJG3LC3Dqb67AZ52x3Z0jU0uB.jpg", trailer: "6ZfuNTqbHE8" },
  antman2: { tmdb: "movie/363088", imdb: "tt5095030", poster: "/cFQEO687n1K6umXbInzocxcnAQz.jpg", backdrop: "/iYdgEUE2W2aJkgqfSjf1x3gFfuV.jpg", trailer: "8_rTIAOohas" },
  cm: { tmdb: "movie/299537", imdb: "tt4154664", poster: "/AtsgWhDnHTq68L0lLsUrCnM7TjG.jpg", backdrop: "/qAzYK4YPSWDc7aa4R43LcwRIAyb.jpg", trailer: "Z1BCujX3pw8" },
  endgame: { tmdb: "movie/299534", imdb: "tt4154796", poster: "/jtDv3lCnST0fZRvdYFwR5CVwK2x.jpg", backdrop: "/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg", trailer: "TcMBFSGVi1c" },
  smffh: { tmdb: "movie/429617", imdb: "tt6320628", poster: "/4q2NNj4S5dG2RLF9CpXsej7yXl.jpg", backdrop: "/34jW8LvjRplM8Pv06cBFDpLlenR.jpg", trailer: "LFoz8ZJWmPs" },

  /* ---------- Phase 4 ---------- */
  wv: { tmdb: "tv/85271", imdb: "tt9140560", poster: "/glKDfE6btIRcVB5zrjspRIs4r52.jpg", backdrop: "/cq62fLH3vwOmiaLKMqkDI86tPtH.jpg", trailer: "sj9J2ecsSpo" },
  fatws: { tmdb: "tv/88396", imdb: "tt9208876", poster: "/6kbAMLteGO8yyewYau6bJ683sw7.jpg", backdrop: "/aTjbqMONy77fHJrIYu14g1F0d5h.jpg", trailer: "IWBsDaFWyTE" },
  loki1: { tmdb: "tv/84958/season/1", imdb: "tt9140554", poster: "/8uVqe9ThcuYVNdh4O0kuijIWMLL.jpg", backdrop: "/q3jHCb4dMfYF6ojikKuHd6LscxC.jpg", trailer: "nW948Va-l10" },
  bw: { tmdb: "movie/497698", imdb: "tt3480822", poster: "/qAZ0pzat24kLdO3o8ejmbLxyOac.jpg", backdrop: "/keIxh0wPr2Ymj0Btjh4gW7JJ89e.jpg", trailer: "ybji16u608U" },
  shangchi: { tmdb: "movie/566525", imdb: "tt9376612", poster: "/9f2Q0U3IOsLgrI2HkvldwSABZy5.jpg", backdrop: "/zxWAv1A34kdYslBi4ekMDtgIGUt.jpg", trailer: "8YjFbMbfXaQ" },
  eternals: { tmdb: "movie/524434", imdb: "tt9032400", poster: "/lFByFSLV5WDJEv3KabbdAF959F2.jpg", backdrop: "/c6H7Z4u73ir3cIoCteuhJh7UCAR.jpg", trailer: "x_me3xsvDgk" },
  hawkeye: { tmdb: "tv/88329", imdb: "tt10160804", poster: "/ct5pNE5dDHryHLDnxyZPYcqO1sz.jpg", backdrop: "/uHESULlKh7VSc0MRcqfyIf9Alk4.jpg", trailer: "5VYb3B1ETlk" },
  nwh: { tmdb: "movie/634649", imdb: "tt10872600", poster: "/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg", backdrop: "/iQFcwSGbZXMkeyKrxbPnwnRo5fl.jpg", trailer: "JfVOs4VSpmA" },
  moonknight: { tmdb: "tv/92749", imdb: "tt10234724", poster: "/x6FsYvt33846IQnDSFxla9j0RX8.jpg", backdrop: "/1uegR4uAxRxiMyX4nQnpzbXhrTw.jpg", trailer: "x7Krla_UxRg" },
  mom: { tmdb: "movie/453395", imdb: "tt9419884", poster: "/dS7WNjAy8kD3Ad096IlpmKFxzN5.jpg", backdrop: "/AdyJH8kDm8xT8IKTlgpEC15ny4u.jpg", trailer: "aWzlQ2N6qqg" },
  msm: { tmdb: "tv/92782", imdb: "tt10857164", poster: "/3HWWh92kZbD7odwJX7nKmXNZsYo.jpg", backdrop: "/mfcLUWASJghU8MTNK38eYktfE83.jpg", trailer: "m9EX0f6V11Y" },
  lat: { tmdb: "movie/616037", imdb: "tt10648342", poster: "/pIkRyD18kl4FhoCNQuWxWu5cBLM.jpg", backdrop: "/jsoz1HlxczSuTx0mDl2h0lxy36l.jpg", trailer: "Go8nTmfrQd8" },
  shehulk: { tmdb: "tv/92783", imdb: "tt10857160", poster: "/5xz2orV8f0usyrfGNshcoXHmiaV.jpg", backdrop: "/eljErfkQUcFUgQkI4I1soZcH8MW.jpg", trailer: "u7JsKhI2An0" },
  wbn: { tmdb: "movie/894205", imdb: "tt15318872", poster: "/mvIvNKRIJPPS7WSFarFhOAGIVnU.jpg", backdrop: "/l1ORpdYr8uFZ9MNYKoq1p6fIc4M.jpg", trailer: "bLEFqhS5WmI" },
  wf: { tmdb: "movie/505642", imdb: "tt9114286", poster: "/sv1xJUazXeYqALzczSZ3O6nkH75.jpg", backdrop: "/83H0C66AcvkwpG2738VCTHMY9uv.jpg", trailer: "_Z3QKkl1WyM" },
  hs: { tmdb: "movie/774752", imdb: "tt13623136", poster: "/8dqXyslZ2hv49Oiob9UjlGSHSTR.jpg", backdrop: "/rfnmMYuZ6EKOBvQLp2wqP21v7sI.jpg", trailer: "OYhFFQl4fLs" },

  /* ---------- Phase 5 ---------- */
  quantum: { tmdb: "movie/640146", imdb: "tt10954600", poster: "/14SLpyaZRyld83ERrxbjvD73D6Q.jpg", backdrop: "/m8JTwHFwX7I7JY5fPe4SjqejWag.jpg", trailer: "ZlNFpri-Y40" },
  gotg3: { tmdb: "movie/447365", imdb: "tt6791350", poster: "/r2J02Z2OpNTctfOSN1Ydgii51I3.jpg", backdrop: "/5YZbUmjbMa3ClvSW1Wj3D6XGolb.jpg", trailer: "u3V5KDHRQvk" },
  si: { tmdb: "tv/114472", imdb: "tt13157618", poster: "/3rINdUPSy9AklJg74jWHOyUXuZd.jpg", backdrop: "/6mOK9j99OFlxGc3ird2jWUeUha9.jpg", trailer: "qZVTkn2NjS0" },
  loki2: { tmdb: "tv/84958/season/2", imdb: "tt9140554", poster: "/oJdVHUYrjdS2IqiNztVIP4GPB1p.jpg", backdrop: "/q3jHCb4dMfYF6ojikKuHd6LscxC.jpg", trailer: "dug56u8NN7g" },
  marvels: { tmdb: "movie/609681", imdb: "tt10676048", poster: "/9GBhzXMFjgcZ3FdR9w3bUMMTps5.jpg", backdrop: "/feSiISwgEpVzR1v3zv2n2AU4ANJ.jpg", trailer: "wS_qbDztgVY" },
  echo: { tmdb: "tv/122226", imdb: "tt13966962", poster: "/vFyJH630cF68LohVYjQW49074Sy.jpg", backdrop: "/u3ySnWqSjM3jedYgJZTR7RWRDDm.jpg", trailer: "AFUKnherhuw" },
  dp3: { tmdb: "movie/533535", imdb: "tt6263850", poster: "/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg", backdrop: "/by8z9Fe8y7p4jo2YlW2SZDnptyT.jpg", trailer: "73_1biulkYk" },
  agatha: { tmdb: "tv/138501", imdb: "tt15571732", poster: "/mGsxKwXUjojitRv2E9qMTbxbBRd.jpg", backdrop: "/tYLXJW1sZQU09VWY1BhSVPKGIwc.jpg", trailer: "R9pXbNz6Vbw" },
  bnw: { tmdb: "movie/822119", imdb: "tt14513804", poster: "/pzIddUEMWhWzfvLI3TwxUG2wGoi.jpg", backdrop: "/ce3prrjh9ZehEl5JinNqr4jIeaB.jpg", trailer: "1pHDWnXmK7Y" },
  dba1: { tmdb: "tv/202555/season/1", imdb: "tt18923754", poster: "/9lLuhV703HGCbnz6FxnqCwIwzAZ.jpg", backdrop: "/qrTAc0ZtQ859Qu5O8cixJzNJpQs.jpg", trailer: "7xALolZzhSM" },
  tb: { tmdb: "movie/986056", imdb: "tt20969586", poster: "/hqcexYHbiTBfDIdDWxrxPtVndBX.jpg", backdrop: "/rthMuZfFv4fqEU4JVbgSW9wQ8rs.jpg", trailer: "-sAOWhvheK8" },
  ironheart: { tmdb: "tv/114471", imdb: "tt13623126", poster: "/dOh6MJpdlQhYpLBhzhNQeYGKTZ5.jpg", backdrop: "/vno2LrEQr3lTOk3U1G1ihZsy64b.jpg", trailer: "WpW36ldAqnM" },

  /* ---------- Phase 6 ---------- */
  f4: { tmdb: "movie/617126", imdb: "tt10676052", poster: "/nf5qaSEvyYSNeFH0YhSs5EsBLX9.jpg", backdrop: "/s94NjfKkcSczZ1FembwmQZwsuwY.jpg", trailer: "pAsmrKyMqaA" },
  wonderman: { tmdb: "tv/198178", imdb: "tt21066182", poster: "/2XSHwBHIvIDPpbcH4ntQIItlThG.jpg", backdrop: "/ldz9THIHaV4orMsUrPT1nlQF51T.jpg", trailer: "lgoxHC7WF9w" },
  dba2: { tmdb: "tv/202555/season/2", imdb: "tt18923754", poster: "/timvsedxh5ce795tsv6EDTZmmXW.jpg", backdrop: "/qrTAc0ZtQ859Qu5O8cixJzNJpQs.jpg", trailer: "U1MqJBVn8Rk" },
  punisher: { tmdb: "movie/1439930", imdb: "tt36042156", poster: "/qQclTgLMDvGBuUBFGHRipxkEwWR.jpg", backdrop: "/qO55CD8tgVL1T4WKn6zYFFiD6lL.jpg", trailer: "oSeqs_xeqv4" },
  bnd: { tmdb: "movie/969681", imdb: "tt22084616", poster: "/bjiS5ipwxb9JFy3XRRN4OAilSeX.jpg", backdrop: "/r08LxMJCbf1SiJIWeyH9aJmdqwC.jpg", trailer: "8TZMtslA3UY" },
  visionquest: { tmdb: "tv/213375", imdb: "tt23112594", poster: "/9GYdl2JK4a8y3WfL3CA4sBPQuTq.jpg", backdrop: "/v50p9hearMiu6BlYfp4O7FACmXl.jpg", trailer: "oSVTAUKyrL8" },
  doom: { tmdb: "movie/1003596", imdb: "tt21357150", poster: "/bh2OuKvq19jBHsloUVCfPSZZw81.jpg", backdrop: "/dWqNVcZ0NOK9MCNdI6qHTcuSzZ3.jpg", trailer: "irVNGjRFZGk" },

  /* ---------- Optional background ---------- */
  spcl: { tmdb: "collection/556", poster: "/bp5PqLa06QA1LsELA1SsKZ008H7.jpg", backdrop: "/waZqriYTuBE3WqXI3SDGi3kfDQE.jpg" },
  xmen: { tmdb: "collection/748", poster: "/31rqs6ZxFdi5nWZZaFPIr17q8jt.jpg", backdrop: "/ykVHlrE3aSvHYeIXOrWDsYZ18vv.jpg" },
  nfdd: { tmdb: "tv/61889", imdb: "tt3322312", poster: "/QWbPaDxiB6LW2LjASknzYBvjMj.jpg", backdrop: "/pPALpad1Fh14g7ejyQjqKzlhrBw.jpg", trailer: "jAy6NJ_D5vU" },
};
