const CURRENT_GAMES_URL = "https://sb2frontend-altenar2.biahosted.com/api/widget/GetLivenow?culture=es-ES&timezoneOffset=300&integration=doradobet&deviceType=1&numFormat=en-GB&countryCode=PE&sportId=66&eventCount=20"
const MAIN_GAME_URL = "https://sb2frontend-altenar2.biahosted.com/api/widget/GetEventDetails?culture=es-ES&timezoneOffset=-60&integration=doradobet&deviceType=1&numFormat=en-GB&countryCode=AT&eventId="
const GAME_SCORE_URL = "https://sb2frontend-altenar2.biahosted.com/api/widget/GetEventTrackerInfo?culture=es-ES&timezoneOffset=300&integration=doradobet&deviceType=1&numFormat=en-GB&countryCode=PE&eventId="

// comment

const getUrls = async () => {

    const gamesResp = await fetch(CURRENT_GAMES_URL)
    const games: any = await gamesResp.json()

    // GET RANDOM GAME
    // const randomIndex = Math.floor(Math.random() * games.events.length);
    // const currentGameId = games.events[randomIndex].id;

   // GET MOST IMPORTANT GAME RIGHT NOW
    const currentGameId = games.events[0].id;

    return {
        main: `${MAIN_GAME_URL}${currentGameId}`,
        gameScore: `${GAME_SCORE_URL}${currentGameId}`,
    }
}

const flow = async () => {
    const { main, gameScore } = await getUrls()
    const resp = await fetch(
        main
    )
    const gameData: any = await resp.json()

    const requiredData = {
        name: gameData.name,
        time: gameData.liveTime,
        odds: gameData.odds.slice(0, 3).map((odd: any) => (`${odd.name} -> ${odd.price}`)).join("\n"),
        score: "",
    }

    const competitorIds = gameData.competitors.map((competitor: any) => ({ id: competitor.id, name: competitor.name }))

    const scoreResp = await fetch(
        gameScore
    )
    const scoreData: any = await scoreResp.json()

    const competitorOrder = scoreData.events[0].competitorIds
    const competitorScore = scoreData.events[0].score

    requiredData.score = competitorOrder.map((id: number, index: number) => {
        const competitor = competitorIds.find((c: any) => c.id === id)

        return `${competitor?.name} -> ${competitorScore[index]}`
      }).join(", ")

    // console.log(requiredData)

    return requiredData
}

// MAIN
// let fetchN = 1
// console.log(fetchN)
// await flow()

/*
setInterval(async () => {
    fetchN++
    console.log(fetchN)
    await flow()
}, 5 * 60 * 1000);
 */

// TO DO missing cards, make dynamic (change if ended or just change to first game result of current playing)

// SERVER
Bun.serve({
    port: 9001,
    async fetch(request) {
        const url = new URL(request.url);
        
        // API routes
        if (url.pathname === "/data") {
            try {
                const data = await flow();
                return Response.json(data);
            } catch (error) {
                console.error("Error in /data endpoint:", error);
                return Response.json(
                    { error: "Failed to fetch data" },
                    { status: 500 }
                );
            }
        }
        
        // Serve index.html
        if (url.pathname === "/") {
            try {
                const htmlFile = Bun.file("index.html");
                const htmlContent = await htmlFile.text();
                return new Response(htmlContent, {
                    headers: { "Content-Type": "text/html" }
                });
            } catch (error) {
                console.error("Error reading index.html:", error);
                return new Response("Index file not found", { status: 404 });
            }
        }
        
        // Serve images with better error handling
        if (url.pathname === "/img/db.webp") {
            try {
                const imageFile = Bun.file("public/img/db.webp");
                const exists = await imageFile.exists();
                if (!exists) throw new Error("Image not found");
                
                return new Response(imageFile, {
                    headers: { 
                        "Content-Type": "image/webp",
                        "Cache-Control": "public, max-age=3600"
                    }
                });
            } catch (error) {
                console.error("Error serving db.webp:", error);
                return new Response("Image not found", { status: 404 });
            }
        }
        
        if (url.pathname === "/img/bg.jpeg") {
            try {
                const imageFile = Bun.file("public/img/bg.jpeg");
                const exists = await imageFile.exists();
                if (!exists) throw new Error("Image not found");
                
                return new Response(imageFile, {
                    headers: { 
                        "Content-Type": "image/jpeg",
                        "Cache-Control": "public, max-age=3600"
                    }
                });
            } catch (error) {
                console.error("Error serving bg.jpeg:", error);
                // Return a fallback background color instead of error
                return new Response("/* fallback background */", { status: 404 });
            }
        }
        
        return new Response("Not found", { status: 404 });
    },
});

console.log('runnin in port', 9001)
