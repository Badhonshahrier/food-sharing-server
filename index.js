const express = require('express');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config()
const admin = require("firebase-admin");
const decoded=Buffer.from(process.env.FB_SERVICE_KEY,"base64").toString("utf8")
const serviceAccount = JSON.parse(decoded)
const cors = require('cors')
const jwt = require('jsonwebtoken')
const app = express()
const port = process.env.PORT || 5000

app.use(cors({
    origin: ['https://food-sharing-auth-9235a.web.app', 'http://localhost:5173'],
    credentials: true
}));
app.use(express.json())

// connect mongodb

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.ca89cnt.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});
admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});


const verifyFirebaseToken = async (req, res, next) => {
    console.log('token in the middleware', req.headers)
    const authHeader = req.headers?.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).send({ message: 'unauthorized access' })
    }
    const token = authHeader.split(" ")[1]
    try {
        const decoded = await admin.auth().verifyIdToken(token)
        console.log("decoded token", decoded)
        req.decoded = decoded
        next()
    }
    catch (error) {
        console.error(error)
        return res.status(401).send({ message: "unauthorized access" })
    }
}


async function run() {
    try {
        // Connect the client to the server	(optional starting in v4.7)
        // wait client.connect();a
        // const featureFoodsCollection = client.db('FoodSharing').collection('featuresfoods')
        const addFoodsCollection = client.db("FoodSharing").collection("addFoods")

        // jwt related
        // app.post('/jwt', async (req, res) => {
        //     const { email } = req.body
        //     const user = { email }
        //     const token = jwt.sign(user, 'secret', { expiresIn: "1h" })
        //     res.send({ token })
        // })














        // quantity based features_foods_apis
        app.get('/featuresfoods', async (req, res) => {
            const result = await addFoodsCollection
                .find({ status: "Available" })
                .sort({ quantityAvailable: -1 })
                .limit(6)
                .toArray();

            res.send(result);
        });

        // add foods related
        app.post('/addfoods', verifyFirebaseToken, async (req, res) => {
            console.log("req header",req.headers)
            const newAddFoods = req.body
            if (newAddFoods.donorEmail !== req.decoded.email) {
                return res.status(403).send({ message: "Forbidden access" });
            }
            const result = await addFoodsCollection.insertOne(newAddFoods)
            res.send(result)

        })
        // those food whose status are available
        app.get("/addfoods/available", async (req, res) => {
            console.log("req header",req.headers)
            const result = await addFoodsCollection.find({ status: "Available" }).sort({ expiryDate: 1 }).toArray()
            res.send(result)

        })
        // details
        app.get("/addfoods/available/:id", async (req, res) => {
            console.log("req header",req.headers)
            const id = req.params.id
            const query = { _id: new ObjectId(id) }
            const result = await addFoodsCollection.findOne(query)
            res.send(result)
        })


        // status requested
        app.patch('/foods/:id', async (req, res) => {
            const id = req.params.id;
            
            const { requesterEmail, requestDate, requestedNotes, } = req.body;
            const filter = { _id: new ObjectId(id) };
            const updateDoc = {
                $set: {
                    requesterEmail,
                    requestDate,
                    requestedNotes,
                    status: "Requested"
                }
            };
            const result = await addFoodsCollection.updateOne(filter, updateDoc);
            res.send(result);
        });




        // stauts requested
        app.get("/addfoods/requested", verifyFirebaseToken, async (req, res) => {
            console.log("req header",req.headers)
            const email = req.query.email
            if (email !== req.decoded.email) {
                return res.status(403).send({ message: "Forbidden access" });
            }
            const result = await addFoodsCollection.find({ status: "Requested", requesterEmail: email }).toArray();
            res.send(result);
        });


        app.get('/my_foods', verifyFirebaseToken, async (req, res) => {
                console.log("req header",req.headers)   
            const email = req.query.email;
            if (email !== req.decoded.email) {
                return res.status(403).send({ message: "Forbidden access" });
            }
            const result = await addFoodsCollection.find({ donorEmail: email }).toArray();
            res.send(result);
        });


        // update
        // app.put("/updatefood/:id", verifyFirebaseToken, async (req, res) => {
        //     const email = req.query.email;
        //     if (email !== req.decoded.email) {
        //         return res.status(403).send({ message: "Forbidden access" });
        //     }
        //     const id = req.params.id
        //     const updatingData = { _id: new ObjectId(id) }
        //     const options = { upsert: true }
        //     const updatedFood = req.body
        //     const updatedDoc = {
        //         $set: updatedFood
        //     }
        //     const result = await addFoodsCollection.updateOne(updatingData, updatedDoc, options)
        //     res.send(result)
        // })

        // ****************
        app.put("/updatefood/:id", verifyFirebaseToken, async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const food = await addFoodsCollection.findOne(query);

            if (!food) {
                return res.status(404).send({ message: "Food not found" });
            }

            if (food.donorEmail !== req.decoded.email) {
                return res.status(403).send({ message: "Forbidden access" });
            }

            const options = { upsert: true };
            const updatedFood = req.body;
            const updatedDoc = {
                $set: updatedFood
            }
            const result = await addFoodsCollection.updateOne(query, updatedDoc, options);
            res.send(result);
        });





        // delete
        // app.delete('/managefood/:id', verifyFirebaseToken, async (req, res) => {
        //     if (email !== req.decoded.email) {
        //         return res.status(403).send({ message: "Forbidden access" });
        //     }
        //     const id = req.params.id
        //     const query = { _id: new ObjectId(id) }
        //     const result = await addFoodsCollection.deleteOne(query)
        //     res.send(result)

        // })



        // **********

        app.delete('/managefood/:id', verifyFirebaseToken, async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const food = await addFoodsCollection.findOne(query);

            if (!food) {
                return res.status(404).send({ message: "Food not found" });
            }

            if (food.donorEmail !== req.decoded.email) {
                return res.status(403).send({ message: "Forbidden access" });
            }

            const result = await addFoodsCollection.deleteOne(query);
            res.send(result);
        });




        // Send a ping to confirm a successful connection
        // await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // Ensures that the client will close when you finish/error
        // await client.close();
    }
}
run().catch(console.dir);




app.get('/', (req, res) => {
    res.send("Food Sharing Server Running......")
})
app.listen(port, () => {
    console.log(`Food Sharing Server Running On The Port ${port}`)
})
