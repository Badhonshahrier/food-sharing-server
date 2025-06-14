const express = require('express');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const cors = require('cors')
const app = express()
const port = process.env.PORT || 5000

app.use(cors())
app.use(express.json())


// connect mongodb

const uri = "mongodb+srv://badhonshahrier404:4GDuDJNFPLI19A5m@cluster0.ca89cnt.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

async function run() {
    try {
        // Connect the client to the server	(optional starting in v4.7)
        // await client.connect();
        // const featureFoodsCollection = client.db('FoodSharing').collection('featuresfoods')
        const addFoodsCollection = client.db("FoodSharing").collection("addFoods")



        // quantity based features_foods_apis
        app.get('/featuresfoods', async (req, res) => {
            const result = await addFoodsCollection
                .find({ status: "Available" })
                .sort({ quantityAvailable: -1 })
                .limit(6)
                .toArray();

            res.send(result);
        });

        // all the available foods
        // app.get('/allfoods', async (req, res) => {
        //     const result = await addFoodsCollection.find().toArray();
        //     res.send(result);
        // });
        // add foods related
        app.post('/addfoods', async (req, res) => {
            const newAddFoods = req.body
            const result = await addFoodsCollection.insertOne(newAddFoods)
            res.send(result)
        })
        // those food whose status are available
        app.get("/addfoods/available", async (req, res) => {
            const result = await addFoodsCollection.find({ status: "Available" }).sort({ expiryDate: 1 }).toArray()
            res.send(result)
        })
        // details
        app.get("/addfoods/available/:id", async (req, res) => {
            const id = req.params.id
            const query = { _id: new ObjectId(id) }
            const result = await addFoodsCollection.findOne(query)
            res.send(result)
        })
        // status requested
        app.patch('/foods/:id', async (req, res) => {
            const id = req.params.id;
            const updatedInfo = req.body;
            const filter = { _id: new ObjectId(id) };
            const updateDoc = { $set: updatedInfo };
            const result = await addFoodsCollection.updateOne(filter, updateDoc);
            res.send(result);
        });
        // stauts requested
        app.get("/addfoods/requested", async (req, res) => {
            const email = req.query.email
            const result = await addFoodsCollection.find({ status: "Requested", requesterEmail: email }).toArray();
            res.send(result);
        });

        // extra jnish
        app.get('/my_foods', async (req, res) => {
            const email = req.query.email;
            const result = await addFoodsCollection.find({ donorEmail: email }).toArray();
            res.send(result);
        });
        // update
        app.put("/updatefood/:id", async (req, res) => {
            const id = req.params.id
            const updatingData = { _id: new ObjectId(id) }
            const options = { upsert: true }
            const updatedFood = req.body
            const updatedDoc = {
                $set: updatedFood
            }
            const result = await addFoodsCollection.updateOne(updatingData, updatedDoc, options)
            res.send(result)
        })
        // delete
        app.delete('/managefood/:id', async (req, res) => {
            const id = req.params.id
            const query = { _id: new ObjectId(id) }
            const result = await addFoodsCollection.deleteOne(query)
            res.send(result)

        })







        // Send a ping to confirm a successful connection
        await client.db("admin").command({ ping: 1 });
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
